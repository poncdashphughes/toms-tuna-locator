// Irish Marine Institute Northeast Atlantic Model (IMI_NEATL)
//
// One free, no-auth, CORS-enabled source for SST, sea surface height,
// salinity, surface currents and mixed-layer depth over 48-58N / -18 to -1E
// at ~1.25km, hourly, running ~3 days ahead. This powers both the scoring
// factors HYCOM/CMEMS could never provide for Irish waters (SSH eddies,
// MLD, currents) and the multi-day trip planner.

import { DATASETS } from '@/config/datasources.js';
import { cache } from './cache.js';
import { withRetry } from './net.js';
import { parseGrid, computeSSTFronts, extractValueAtPoint } from './erddap.js';

const FETCH_TIMEOUT = 30000;
export const FORECAST_DAYS = 3; // today + 2 — comfortably inside the model run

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

export function neatlCovers(lat, lng) {
  const c = DATASETS.neatl.coverage;
  return lat >= c.latMin && lat <= c.latMax && lng >= c.lonMin && lng <= c.lonMax;
}

// Bounding box around the NEATL-covered zones, padded and clipped to coverage
function boxForZones(zones) {
  const covered = zones.filter(z => neatlCovers(z.lat, z.lng));
  if (covered.length === 0) return null;
  const c = DATASETS.neatl.coverage;
  const pad = 0.75;
  return {
    latMin: Math.max(c.latMin, Math.min(...covered.map(z => z.lat)) - pad),
    latMax: Math.min(c.latMax, Math.max(...covered.map(z => z.lat)) + pad),
    lonMin: Math.max(c.lonMin, Math.min(...covered.map(z => z.lng)) - pad),
    lonMax: Math.min(c.lonMax, Math.max(...covered.map(z => z.lng)) + pad),
  };
}

function noonUTC(date = null, dayOffset = 0) {
  const d = date ? new Date(`${date}T12:00:00Z`) : new Date();
  d.setUTCHours(12, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + dayOffset);
  return d.toISOString().replace('.000Z', 'Z');
}

function buildUrl(box, timeConstraint) {
  const ds = DATASETS.neatl;
  const lat = `[(${box.latMin}):${ds.queryStride}:(${box.latMax})]`;
  const lon = `[(${box.lonMin}):${ds.queryStride}:(${box.lonMax})]`;
  const query = ds.variables.map(v => `${v}${timeConstraint}${lat}${lon}`).join(',');
  return `${ds.base}/griddap/${ds.id}.json?${query}`;
}

// Fetch daily-noon snapshots (selected/current day + forecast days) in one
// request. Falls back to a single snapshot, then to the model's last step.
export async function fetchNEATL(zones, date = null) {
  const box = boxForZones(zones);
  if (!box) return null;

  const ds = DATASETS.neatl;
  const boxKey = [box.latMin, box.latMax, box.lonMin, box.lonMax].map(v => v.toFixed(1)).join('_');
  const cacheKey = `neatl_${date || 'latest'}_${boxKey}`;
  const cached = cache.get(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  const start = noonUTC(date, 0);
  const end = noonUTC(date, FORECAST_DAYS - 1);

  let json = null;
  // Hourly axis, stride 24 = one snapshot per day. Each constraint is the
  // next fallback; the first (full forecast range) is retried for blips.
  const constraints = [`[(${start}):24:(${end})]`, `[(${start})]`, '[(last)]'];
  for (let i = 0; i < constraints.length; i++) {
    try {
      const fetchOnce = () => fetchWithTimeout(buildUrl(box, constraints[i]));
      json = i === 0 ? await withRetry(fetchOnce, { attempts: 2 }) : await fetchOnce();
      break;
    } catch (err) {
      console.warn(`NEATL fetch failed for ${constraints[i]}:`, err.message);
    }
  }

  if (!json) {
    // Server down — serve the last good pull if we have one
    const stale = cache.getStale(cacheKey);
    if (stale) {
      console.warn('NEATL unavailable; serving cached data');
      return { ...stale.data, stale: true, cachedAt: stale.storedAt };
    }
    throw new Error('NEATL unavailable');
  }

  const result = parseNEATL(json);
  if (!result) throw new Error('NEATL parse failed');

  cache.set(cacheKey, result, ds.ttlMinutes);
  return result;
}

// Split the multi-time response into per-day grid sets with derived fields
function parseNEATL(json) {
  const table = json.table;
  const timeIdx = table.columnNames.indexOf('time');
  if (timeIdx < 0 || table.rows.length === 0) return null;

  const byTimeRows = new Map();
  table.rows.forEach(r => {
    const t = r[timeIdx];
    if (!byTimeRows.has(t)) byTimeRows.set(t, []);
    byTimeRows.get(t).push(r);
  });

  const times = [...byTimeRows.keys()].sort();
  const vars = DATASETS.neatl.variables;

  const byTime = times.map(t => {
    const grids = parseGrid(
      { table: { columnNames: table.columnNames, rows: byTimeRows.get(t) } },
      vars
    );
    if (!grids) return null;

    const sst = grids.sea_surface_temperature;
    const ssh = grids.sea_surface_height;
    return {
      sst,
      salinity: grids.sea_surface_salinity,
      u: grids.sea_surface_x_velocity,
      v: grids.sea_surface_y_velocity,
      mld: grids.mixed_layer_depth,
      sstFronts: computeSSTFronts(sst),
      sshAnomaly: computeSSHAnomaly(ssh),
    };
  }).filter(Boolean);

  return { times, byTime };
}

// Spatial demeaning of SSH highlights mesoscale highs/lows (eddies) without
// needing a long-term reference surface.
function computeSSHAnomaly(sshGrid) {
  if (!sshGrid || !sshGrid.data) return null;

  let sum = 0, n = 0;
  sshGrid.data.forEach(row => row.forEach(v => {
    if (v != null && !isNaN(v)) { sum += v; n++; }
  }));
  if (n === 0) return null;
  const mean = sum / n;

  return {
    ...sshGrid,
    data: sshGrid.data.map(row => row.map(v => (v != null && !isNaN(v) ? v - mean : null))),
  };
}

// Extract all NEATL-derived values at a point for a given day index
export function extractNEATLAtPoint(neatl, dayIdx, lat, lng) {
  const empty = { sst: null, sstGradient: null, sshAnomaly: null, salinity: null, currentSpeed: null, mld: null };
  if (!neatl || !neatl.byTime || neatl.byTime.length === 0) return empty;

  const day = neatl.byTime[Math.min(dayIdx, neatl.byTime.length - 1)];
  const u = extractValueAtPoint(day.u, lat, lng);
  const v = extractValueAtPoint(day.v, lat, lng);

  return {
    sst: extractValueAtPoint(day.sst, lat, lng),
    sstGradient: extractValueAtPoint(day.sstFronts, lat, lng),
    sshAnomaly: extractValueAtPoint(day.sshAnomaly, lat, lng),
    salinity: extractValueAtPoint(day.salinity, lat, lng),
    currentSpeed: u != null && v != null ? Math.sqrt(u * u + v * v) : null,
    mld: extractValueAtPoint(day.mld, lat, lng),
  };
}
