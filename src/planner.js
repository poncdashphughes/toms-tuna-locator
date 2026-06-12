// Multi-day trip planner — "when do I go, and where?"
//
// Combines the NEATL model's forecast days (full ocean scoring) with
// Open-Meteo's 7-day wind/wave forecast (safety gate) to rank the days
// ahead. Days beyond the ocean model's horizon reuse its last day's ocean
// state (water changes slowly) with the weather updated per day.

import { scoreAllZones } from './scoring/engine.js';
import { calculateDistance } from './map/routes.js';

export const PLANNER_DAYS = 5;

// With a launch point set, ignore zones beyond a realistic day-trip range —
// otherwise a far-off zone "wins" any day the local water is gated off.
const MAX_PLAN_RANGE_NM = 150;

// Sea-state gate for a small boat heading offshore. Thresholds are shown to
// the user so they can apply their own judgment for their boat.
function weatherGate(windMaxKnots, waveMax) {
  if (windMaxKnots == null && waveMax == null) return 'unknown';
  if ((windMaxKnots ?? 0) > 25 || (waveMax ?? 0) > 3.0) return 'nogo';
  if ((windMaxKnots ?? 0) > 18 || (waveMax ?? 0) > 2.0) return 'caution';
  return 'go';
}

const GATE_MULTIPLIER = { go: 1.0, caution: 0.6, nogo: 0, unknown: 0.5 };

// Build the day-by-day outlook. Returns [{date, label, gate, bestZone, score,
// windMaxKnots, waveMax, oceanLive}]
export function planDays(zones, allData, speciesPrefs, launchPoint = null) {
  // Forecast dates come from the weather feed (today forward, UTC-aligned)
  const anyWeather = Object.values(allData.weather || {}).find(w => w?.dailyForecast?.length);
  if (!anyWeather) return [];

  const dates = anyWeather.dailyForecast.slice(0, PLANNER_DAYS).map(d => d.date);
  const oceanDays = allData.neatl?.byTime?.length || 1;

  return dates.map((dateStr, dayIdx) => {
    const scored = scoreAllZones(zones, allData, speciesPrefs, dayIdx, dateStr);

    // Pick the best zone for the day: ocean score gated by that zone's
    // forecast sea state, with distance from launch factored in if set.
    let best = null;
    for (const item of scored) {
      let dist = null;
      if (launchPoint) {
        dist = calculateDistance(launchPoint.lat, launchPoint.lng, item.zone.lat, item.zone.lng);
        if (dist > MAX_PLAN_RANGE_NM) continue;
      }
      const fc = (allData.weather[item.zone.id]?.dailyForecast || []).find(d => d.date === dateStr);
      const gate = weatherGate(fc?.windMaxKnots, fc?.waveMax);
      let combined = item.score * GATE_MULTIPLIER[gate];
      if (dist != null) {
        combined = combined * 0.6 + Math.max(0, 1 - dist / MAX_PLAN_RANGE_NM) * 0.4 * GATE_MULTIPLIER[gate];
      }
      if (!best || combined > best.combined) {
        best = { item, gate, combined, windMaxKnots: fc?.windMaxKnots ?? null, waveMax: fc?.waveMax ?? null };
      }
    }
    if (!best) return null;

    const d = new Date(`${dateStr}T12:00:00Z`);
    const label = dayIdx === 0 ? 'Today'
      : dayIdx === 1 ? 'Tomorrow'
      : d.toLocaleDateString('en-IE', { weekday: 'short', timeZone: 'UTC' });

    return {
      date: dateStr,
      label,
      gate: best.gate,
      bestZone: best.item.zone,
      score: best.item.score,
      combined: best.combined,
      windMaxKnots: best.windMaxKnots,
      waveMax: best.waveMax,
      oceanLive: dayIdx < oceanDays,
    };
  }).filter(Boolean);
}

const GATE_LABEL = { go: 'GO', caution: 'CAUTION', nogo: 'NO-GO', unknown: '—' };

export function renderPlanner(container, plan, onSelectDay) {
  if (!plan || plan.length === 0) {
    container.innerHTML = '<p class="planner-empty">Forecast unavailable</p>';
    return;
  }

  // Highlight the best fishable day
  const bestIdx = plan.reduce((bi, p, i) => (p.combined > plan[bi].combined ? i : bi), 0);

  container.innerHTML = plan.map((p, i) => `
    <div class="planner-day gate-${p.gate} ${i === bestIdx && p.gate !== 'nogo' ? 'best-day' : ''}" data-day="${i}">
      <div class="planner-day-head">
        <span class="planner-day-label">${p.label}</span>
        <span class="planner-gate">${GATE_LABEL[p.gate]}</span>
      </div>
      <div class="planner-zone">${p.bestZone.name}</div>
      <div class="planner-metrics">
        <span title="Habitat score${p.oceanLive ? '' : ' (ocean model beyond horizon — estimate)'}">🎯 ${Math.round(p.score * 100)}%${p.oceanLive ? '' : '*'}</span>
        <span title="Max wind">💨 ${p.windMaxKnots != null ? Math.round(p.windMaxKnots) + 'kt' : '—'}</span>
        <span title="Max waves">🌊 ${p.waveMax != null ? p.waveMax.toFixed(1) + 'm' : '—'}</span>
      </div>
    </div>
  `).join('');

  if (onSelectDay) {
    container.querySelectorAll('.planner-day').forEach(el => {
      el.addEventListener('click', () => onSelectDay(plan[parseInt(el.dataset.day, 10)]));
    });
  }
}
