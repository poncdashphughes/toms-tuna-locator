// HYCOM data fetching — ocean currents, salinity, temperature at depth

import { DATASETS } from '@/config/datasources.js';
import { REGION_BOUNDS } from '@/config/zones.js';
import { cache } from './cache.js';

const FETCH_TIMEOUT = 20000; // HYCOM can be slow

async function fetchWithTimeout(url, timeout = FETCH_TIMEOUT) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return await resp.json();
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

// Fetch HYCOM surface data (currents, salinity) for a region
export async function fetchHYCOMData(regionKey, date = null) {
  const cacheKey = `hycom_${regionKey}_${date || 'latest'}`;
  const cached = cache.get(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  const ds = DATASETS.hycom;
  const bounds = REGION_BOUNDS[regionKey];
  if (!bounds) throw new Error(`Unknown region: ${regionKey}`);

  const base = ds.base;
  const time = date ? `[(${date}T12:00:00Z)]` : '[(last)]';
  const depth = '[(0.0)]'; // Surface
  const lat = `[(${bounds.latMin}):(${bounds.latMax})]`;
  const lon = `[(${bounds.lonMin}):(${bounds.lonMax})]`;

  // Fetch water_u and water_v for current speed, salinity for water mass
  const vars = `water_u${time}${depth}${lat}${lon},water_v${time}${depth}${lat}${lon},salinity${time}${depth}${lat}${lon}`;
  const url = `${base}/griddap/${ds.id}.json?${vars}`;

  try {
    const json = await fetchWithTimeout(url);
    const result = parseHYCOMGrid(json);
    if (result) {
      cache.set(cacheKey, result, ds.ttlMinutes);
    }
    return result;
  } catch (err) {
    console.warn(`HYCOM fetch failed for ${regionKey}:`, err.message);
    return null;
  }
}

function parseHYCOMGrid(json) {
  const table = json.table;
  const colNames = table.columnNames;
  const latIdx = colNames.indexOf('latitude');
  const lonIdx = colNames.indexOf('longitude');
  const uIdx = colNames.indexOf('water_u');
  const vIdx = colNames.indexOf('water_v');
  const salIdx = colNames.indexOf('salinity');

  if (latIdx < 0 || lonIdx < 0) return null;

  const rows = table.rows;
  if (rows.length === 0) return null;

  // Build point map keyed by "lat,lon"
  const points = new Map();
  rows.forEach(r => {
    const lat = r[latIdx];
    const lon = r[lonIdx];
    if (lat == null || lon == null) return;
    const key = `${lat},${lon}`;
    if (!points.has(key)) {
      points.set(key, { lat, lon, u: null, v: null, salinity: null });
    }
    const p = points.get(key);
    if (uIdx >= 0 && r[uIdx] != null) p.u = r[uIdx];
    if (vIdx >= 0 && r[vIdx] != null) p.v = r[vIdx];
    if (salIdx >= 0 && r[salIdx] != null) p.salinity = r[salIdx];
  });

  // Calculate current speed
  const result = [];
  points.forEach(p => {
    const speed = (p.u != null && p.v != null) ? Math.sqrt(p.u * p.u + p.v * p.v) : null;
    result.push({ lat: p.lat, lon: p.lon, currentSpeed: speed, salinity: p.salinity });
  });

  return result;
}

// Extract HYCOM values at a specific lat/lon (nearest neighbor from array of points)
export function extractHYCOMAtPoint(hycomData, lat, lon) {
  if (!hycomData || !Array.isArray(hycomData) || hycomData.length === 0) {
    return { currentSpeed: null, salinity: null };
  }

  let closest = hycomData[0];
  let minDist = Infinity;

  for (const p of hycomData) {
    const d = (p.lat - lat) ** 2 + (p.lon - lon) ** 2;
    if (d < minDist) {
      minDist = d;
      closest = p;
    }
  }

  return {
    currentSpeed: closest.currentSpeed,
    salinity: closest.salinity,
  };
}
