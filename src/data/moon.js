// USNO Moon Phase API

import { cache } from './cache.js';

const FETCH_TIMEOUT = 8000;

export async function fetchMoonPhase(date = null) {
  const dateStr = date || new Date().toISOString().split('T')[0];
  const cacheKey = `moon_${dateStr}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://aa.usno.navy.mil/api/moon/phases/date?date=${dateStr}&nump=4`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();

    // Calculate approximate illumination from phase data
    const phases = data.phasedata || [];
    const result = parseMoonData(phases, dateStr);

    cache.set(cacheKey, result, 720); // 12 hours cache
    return result;
  } catch (err) {
    console.warn('Moon phase fetch failed:', err.message);
    // Fall back to astronomical calculation
    return calculateMoonPhase(dateStr);
  }
}

function parseMoonData(phases, dateStr) {
  // Find the nearest phase
  const target = new Date(dateStr);
  let nearest = null;
  let minDist = Infinity;

  for (const p of phases) {
    const phaseDate = new Date(`${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`);
    const dist = Math.abs(phaseDate - target);
    if (dist < minDist) {
      minDist = dist;
      nearest = p;
    }
  }

  // Estimate illumination based on phase
  const illumination = estimateIllumination(nearest?.phase, minDist / (1000 * 60 * 60 * 24));

  return {
    phase: nearest?.phase || 'Unknown',
    illumination,
    phaseName: nearest?.phase || 'Unknown',
  };
}

function estimateIllumination(phase, daysFromPhase) {
  // Rough illumination based on phase name
  const baseIllumination = {
    'New Moon': 0,
    'First Quarter': 50,
    'Full Moon': 100,
    'Last Quarter': 50,
  };

  const base = baseIllumination[phase] ?? 50;
  // Adjust slightly based on distance from exact phase
  return Math.max(0, Math.min(100, base));
}

// Astronomical fallback calculation
function calculateMoonPhase(dateStr) {
  const date = new Date(dateStr);
  // Synodic month = 29.53059 days
  // Known new moon: Jan 6, 2000
  const knownNew = new Date(2000, 0, 6, 18, 14);
  const diff = (date - knownNew) / (1000 * 60 * 60 * 24);
  const phase = ((diff % 29.53059) + 29.53059) % 29.53059;

  // Phase 0 = new, 14.76 = full
  const illumination = (1 - Math.cos(2 * Math.PI * phase / 29.53059)) / 2 * 100;

  let phaseName;
  if (phase < 1.85) phaseName = 'New Moon';
  else if (phase < 7.38) phaseName = 'Waxing Crescent';
  else if (phase < 9.23) phaseName = 'First Quarter';
  else if (phase < 14.77) phaseName = 'Waxing Gibbous';
  else if (phase < 16.61) phaseName = 'Full Moon';
  else if (phase < 22.15) phaseName = 'Waning Gibbous';
  else if (phase < 23.99) phaseName = 'Last Quarter';
  else if (phase < 27.68) phaseName = 'Waning Crescent';
  else phaseName = 'New Moon';

  return { phase: phaseName, illumination: Math.round(illumination), phaseName };
}
