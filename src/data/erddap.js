// ERDDAP data fetching — SST, Chlorophyll grids + SST front detection (Sobel)
//
// NOAA servers are fetched via JSONP (no CORS headers). Grid parsing is
// shared with the Marine Institute NEATL module.

import { DATASETS } from '@/config/datasources.js';
import { REGION_BOUNDS } from '@/config/zones.js';
import { cache } from './cache.js';
import { fetchJSONP } from './jsonp.js';
import { withRetry } from './net.js';

// Build griddap URL for a bounding box.
// Handles datasets with a length-1 altitude dimension and descending
// latitude axes (constraints must follow axis direction).
function buildGridUrl(ds, bounds, date = null) {
  const timeConstraint = date ? `[(${date}T12:00:00Z)]` : '[(last)]';
  const altConstraint = ds.hasAltitude ? '[(0.0)]' : '';
  const stride = ds.queryStride > 1 ? `:${ds.queryStride}` : '';
  const latConstraint = ds.latDescending
    ? `[(${bounds.latMax})${stride}:(${bounds.latMin})]`
    : `[(${bounds.latMin})${stride}:(${bounds.latMax})]`;
  const lonConstraint = `[(${bounds.lonMin})${stride}:(${bounds.lonMax})]`;
  return `${ds.base}/griddap/${ds.id}.json?${ds.variable}${timeConstraint}${altConstraint}${latConstraint}${lonConstraint}`;
}

// Parse ERDDAP JSON response into structured grid(s).
// `variables` may be a single name or an array; returns a single grid or a
// map of variable -> grid. Rows are bucketed by unique lat/lon so axis
// direction and extra dimensions (time, altitude) don't matter.
export function parseGrid(json, variables) {
  const single = typeof variables === 'string';
  const varList = single ? [variables] : variables;

  const table = json.table;
  const colNames = table.columnNames;
  const latIdx = colNames.indexOf('latitude');
  const lonIdx = colNames.indexOf('longitude');
  const valIdxs = varList.map(v => colNames.indexOf(v));

  if (latIdx < 0 || lonIdx < 0 || valIdxs.some(i => i < 0)) return null;

  const rows = table.rows;
  if (rows.length === 0) return null;

  const latSet = new Set();
  const lonSet = new Set();
  rows.forEach(r => {
    if (r[latIdx] != null) latSet.add(r[latIdx]);
    if (r[lonIdx] != null) lonSet.add(r[lonIdx]);
  });

  const lats = [...latSet].sort((a, b) => a - b);
  const lons = [...lonSet].sort((a, b) => a - b);
  const nRows = lats.length;
  const nCols = lons.length;
  if (nRows === 0 || nCols === 0) return null;

  const latMap = new Map(lats.map((v, i) => [v, i]));
  const lonMap = new Map(lons.map((v, i) => [v, i]));
  const latStep = nRows > 1 ? lats[1] - lats[0] : 0.1;
  const lonStep = nCols > 1 ? lons[1] - lons[0] : 0.1;

  const makeGrid = () => ({
    data: Array.from({ length: nRows }, () => new Array(nCols).fill(null)),
    lats, lons, nRows, nCols,
    latMin: lats[0], latMax: lats[nRows - 1],
    lonMin: lons[0], lonMax: lons[nCols - 1],
    latStep, lonStep,
  });

  const grids = varList.map(makeGrid);

  rows.forEach(r => {
    const li = latMap.get(r[latIdx]);
    const lo = lonMap.get(r[lonIdx]);
    if (li === undefined || lo === undefined) return;
    valIdxs.forEach((vi, g) => {
      const val = r[vi];
      grids[g].data[li][lo] = val != null && !isNaN(val) ? val : null;
    });
  });

  if (single) return grids[0];
  return Object.fromEntries(varList.map((v, i) => [v, grids[i]]));
}

// Serve the last cached value (even if its TTL expired) when a live fetch
// fails, tagged so callers/UI can flag it as delayed. Re-throws if nothing
// is cached.
function staleOrThrow(cacheKey, err, label) {
  const stale = cache.getStale(cacheKey);
  if (stale) {
    console.warn(`${label} live fetch failed (${err.message}); serving cached data from ${stale.storedAt ? new Date(stale.storedAt).toISOString() : 'earlier'}`);
    return { ...stale.data, fromCache: true, stale: true, cachedAt: stale.storedAt };
  }
  throw err;
}

// Fetch SST grid for a region (NASA MUR via JSONP)
export async function fetchSSTGrid(regionKey, date = null) {
  const cacheKey = `sst_${regionKey}_${date || 'latest'}`;
  const cached = cache.get(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  const ds = DATASETS.sst;
  const bounds = REGION_BOUNDS[regionKey];
  if (!bounds) throw new Error(`Unknown region: ${regionKey}`);

  try {
    const url = buildGridUrl(ds, bounds, date);
    const json = await withRetry(() => fetchJSONP(url), { attempts: 2 });
    const grid = parseGrid(json, ds.variable);
    if (!grid) throw new Error(`No SST data for ${regionKey}`);
    cache.set(cacheKey, grid, ds.ttlMinutes);
    return grid;
  } catch (err) {
    return staleOrThrow(cacheKey, err, `SST ${regionKey}`);
  }
}

// Fetch chlorophyll grid for a region (gap-filled DINEOF via JSONP).
// The DINEOF product lags a few days, so "latest" uses [(last)] and a
// chosen date falls back to [(last)] if the exact day isn't published yet.
export async function fetchChlorophyllGrid(regionKey, date = null) {
  const cacheKey = `chloro_${regionKey}_${date || 'latest'}`;
  const cached = cache.get(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  const ds = DATASETS.chlorophyll;
  const bounds = REGION_BOUNDS[regionKey];
  if (!bounds) throw new Error(`Unknown region: ${regionKey}`);

  try {
    let json;
    try {
      json = await withRetry(() => fetchJSONP(buildGridUrl(ds, bounds, date)), { attempts: 2 });
    } catch (err) {
      // DINEOF lags a few days — try the latest available once before giving up
      json = await fetchJSONP(buildGridUrl(ds, bounds, null));
    }
    const grid = parseGrid(json, ds.variable);
    if (!grid) throw new Error(`No chlorophyll data for ${regionKey}`);
    cache.set(cacheKey, grid, ds.ttlMinutes);
    return grid;
  } catch (err) {
    return staleOrThrow(cacheKey, err, `Chlorophyll ${regionKey}`);
  }
}

// Extract value at a specific lat/lon from a grid (nearest neighbor)
export function extractValueAtPoint(grid, lat, lon) {
  if (!grid || !grid.data) return null;

  const latIdx = Math.round((lat - grid.latMin) / grid.latStep);
  const lonIdx = Math.round((lon - grid.lonMin) / grid.lonStep);
  const clampedLat = Math.max(0, Math.min(grid.nRows - 1, latIdx));
  const clampedLon = Math.max(0, Math.min(grid.nCols - 1, lonIdx));

  return grid.data[clampedLat][clampedLon];
}

// Compute SST gradient magnitude using Sobel operator (front detection)
export function computeSSTFronts(sstGrid) {
  if (!sstGrid || !sstGrid.data) return null;

  const { data, nRows, nCols, latStep, lonStep } = sstGrid;
  const gradients = Array.from({ length: nRows }, () => new Array(nCols).fill(0));

  const Kx = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]];
  const Ky = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]];

  for (let r = 1; r < nRows - 1; r++) {
    const lat = sstGrid.latMin + r * latStep;
    const kmPerDegLat = 111.32;
    const kmPerDegLon = 111.32 * Math.cos(lat * Math.PI / 180);

    for (let c = 1; c < nCols - 1; c++) {
      let gx = 0, gy = 0;
      let valid = true;

      for (let kr = -1; kr <= 1; kr++) {
        for (let kc = -1; kc <= 1; kc++) {
          const val = data[r + kr][c + kc];
          if (val === null || isNaN(val)) { valid = false; break; }
          gx += val * Kx[kr + 1][kc + 1];
          gy += val * Ky[kr + 1][kc + 1];
        }
        if (!valid) break;
      }

      if (valid) {
        // Normalize to degrees C per km
        const gxNorm = gx / (lonStep * kmPerDegLon * 2);
        const gyNorm = gy / (latStep * kmPerDegLat * 2);
        gradients[r][c] = Math.sqrt(gxNorm * gxNorm + gyNorm * gyNorm);
      }
    }
  }

  return {
    data: gradients, nRows, nCols,
    latMin: sstGrid.latMin, lonMin: sstGrid.lonMin,
    latStep, lonStep,
  };
}

// Extract gradient value at a point
export function extractGradientAtPoint(frontGrid, lat, lon) {
  return extractValueAtPoint(frontGrid, lat, lon);
}
