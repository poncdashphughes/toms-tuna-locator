// Global altimetry — real SSH anomalies (SLA) and geostrophic surface
// currents for zones outside the NEATL model (US Atlantic, southern Biscay).
// NOAA CoastWatch ERDDAP via JSONP; 0.25 deg, nowcast with ~1-2 day lag.

import { DATASETS } from '@/config/datasources.js';
import { REGION_BOUNDS } from '@/config/zones.js';
import { cache } from './cache.js';
import { fetchJSONP } from './jsonp.js';
import { withRetry } from './net.js';
import { parseGrid, extractValueAtPoint } from './erddap.js';

function buildUrl(ds, bounds, date) {
  const time = date ? `[(${date}T00:00:00Z)]` : '[(last)]';
  const lat = `[(${bounds.latMin}):(${bounds.latMax})]`;
  const lon = `[(${bounds.lonMin}):(${bounds.lonMax})]`;
  const vars = ds.variables || [ds.variable];
  return `${ds.base}/griddap/${ds.id}.json?${vars.map(v => `${v}${time}${lat}${lon}`).join(',')}`;
}

// NRT products lag a day or two — fall back to the latest published day.
// Each attempt is retried to ride out transient ERDDAP 503s.
async function fetchWithDateFallback(ds, bounds, date) {
  try {
    return await withRetry(() => fetchJSONP(buildUrl(ds, bounds, date)), { attempts: 2 });
  } catch (err) {
    if (!date) throw err;
    return await fetchJSONP(buildUrl(ds, bounds, null));
  }
}

// Fetch SLA + current grids for a region. Returns { sla, u, v } grids.
export async function fetchAltimetry(regionKey, date = null) {
  const cacheKey = `altimetry_${regionKey}_${date || 'latest'}`;
  const cached = cache.get(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  const bounds = REGION_BOUNDS[regionKey];
  if (!bounds) throw new Error(`Unknown region: ${regionKey}`);

  try {
    const [sshJson, curJson] = await Promise.all([
      fetchWithDateFallback(DATASETS.altimetrySSH, bounds, date),
      fetchWithDateFallback(DATASETS.altimetryCurrents, bounds, date),
    ]);

    const sla = parseGrid(sshJson, DATASETS.altimetrySSH.variable);
    const currents = parseGrid(curJson, DATASETS.altimetryCurrents.variables);
    if (!sla && !currents) throw new Error(`No altimetry data for ${regionKey}`);

    const result = {
      sla,
      u: currents?.u_current ?? null,
      v: currents?.v_current ?? null,
    };

    cache.set(cacheKey, result, DATASETS.altimetrySSH.ttlMinutes);
    return result;
  } catch (err) {
    // Serve last good pull (even if expired) when the server is down
    const stale = cache.getStale(cacheKey);
    if (stale) {
      console.warn(`Altimetry ${regionKey} live fetch failed (${err.message}); serving cached data`);
      return { ...stale.data, stale: true, cachedAt: stale.storedAt };
    }
    throw err;
  }
}

export function extractAltimetryAtPoint(alt, lat, lng) {
  if (!alt) return { sshAnomaly: null, currentSpeed: null };
  const u = extractValueAtPoint(alt.u, lat, lng);
  const v = extractValueAtPoint(alt.v, lat, lng);
  return {
    sshAnomaly: extractValueAtPoint(alt.sla, lat, lng),
    currentSpeed: u != null && v != null ? Math.sqrt(u * u + v * v) : null,
  };
}
