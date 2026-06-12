// NOAA CO-OPS Tides API — tidal data for coastal zones

import { EXTERNAL_APIS } from '@/config/datasources.js';
import { cache } from './cache.js';

// This is a lighter-priority data source — only relevant for near-shore zones
// For now, we don't use it in scoring but expose it for the conditions panel

const COASTAL_STATIONS = {
  // Mapping of approximate regions to NOAA station IDs
  'new-england': '8447930',   // Woods Hole, MA
  'mid-atlantic': '8534720',  // Atlantic City, NJ
  'southeast': '8665530',     // Charleston, SC
  'florida': '8723214',       // Virginia Key, FL
};

export async function fetchTideData(regionKey) {
  const stationId = COASTAL_STATIONS[regionKey];
  if (!stationId) return null;

  const cacheKey = `tides_${stationId}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  try {
    const today = new Date().toISOString().split('T')[0].replace(/-/g, '');
    const url = `${EXTERNAL_APIS.noaaTides}?begin_date=${today}&range=24&station=${stationId}&product=predictions&datum=MLLW&time_zone=lst_ldt&units=english&format=json&interval=hilo`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!resp.ok) return null;
    const data = await resp.json();

    const predictions = (data.predictions || []).map(p => ({
      time: p.t,
      height: parseFloat(p.v),
      type: p.type === 'H' ? 'High' : 'Low',
    }));

    const result = { stationId, predictions };
    cache.set(cacheKey, result, 360);
    return result;
  } catch {
    return null;
  }
}
