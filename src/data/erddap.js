// ERDDAP data fetching — SST, Chlorophyll grids + SST front detection (Sobel)

import { ERDDAP_BASE, DATASETS } from '@/config/datasources.js';
import { REGION_BOUNDS } from '@/config/zones.js';
import { cache } from './cache.js';

const FETCH_TIMEOUT = 15000; // 15 seconds

// Build griddap URL for a bounding box
function buildGridUrl(datasetId, variable, bounds, stride, date = null) {
  const timeConstraint = date ? `[(${date}T12:00:00Z)]` : '[(last)]';
  const latConstraint = `[(${bounds.latMin}):${stride}:(${bounds.latMax})]`;
  const lonConstraint = `[(${bounds.lonMin}):${stride}:(${bounds.lonMax})]`;
  return `${ERDDAP_BASE}/griddap/${datasetId}.json?${variable}${timeConstraint}${latConstraint}${lonConstraint}`;
}

// Parse ERDDAP JSON response into structured grid
function parseGrid(json, variable) {
  const table = json.table;
  const colNames = table.columnNames;
  const latIdx = colNames.indexOf('latitude');
  const lonIdx = colNames.indexOf('longitude');
  const valIdx = colNames.indexOf(variable);

  if (latIdx < 0 || lonIdx < 0 || valIdx < 0) return null;

  const rows = table.rows;
  if (rows.length === 0) return null;

  // Extract unique lats and lons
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

  // Build 2D grid
  const data = Array.from({ length: nRows }, () => new Array(nCols).fill(null));
  const latMap = new Map(lats.map((v, i) => [v, i]));
  const lonMap = new Map(lons.map((v, i) => [v, i]));

  rows.forEach(r => {
    const li = latMap.get(r[latIdx]);
    const lo = lonMap.get(r[lonIdx]);
    if (li !== undefined && lo !== undefined) {
      const val = r[valIdx];
      data[li][lo] = val != null && !isNaN(val) ? val : null;
    }
  });

  const latStep = nRows > 1 ? lats[1] - lats[0] : 0.1;
  const lonStep = nCols > 1 ? lons[1] - lons[0] : 0.1;

  return {
    data, lats, lons, nRows, nCols,
    latMin: lats[0], latMax: lats[nRows - 1],
    lonMin: lons[0], lonMax: lons[nCols - 1],
    latStep, lonStep,
  };
}

// Fetch with timeout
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

// Fetch SST grid for a region
export async function fetchSSTGrid(regionKey, date = null) {
  const cacheKey = `sst_${regionKey}_${date || 'latest'}`;
  const cached = cache.get(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  const ds = DATASETS.sst;
  const bounds = REGION_BOUNDS[regionKey];
  if (!bounds) throw new Error(`Unknown region: ${regionKey}`);

  const url = buildGridUrl(ds.id, ds.variable, bounds, ds.queryStride, date);
  const json = await fetchWithTimeout(url);
  const grid = parseGrid(json, ds.variable);
  if (!grid) throw new Error(`No SST data for ${regionKey}`);

  cache.set(cacheKey, grid, ds.ttlMinutes);
  return grid;
}

// Fetch chlorophyll grid for a region
export async function fetchChlorophyllGrid(regionKey, date = null) {
  const cacheKey = `chloro_${regionKey}_${date || 'latest'}`;
  const cached = cache.get(cacheKey);
  if (cached) return { ...cached, fromCache: true };

  const ds = DATASETS.chlorophyll;
  const bounds = REGION_BOUNDS[regionKey];
  if (!bounds) throw new Error(`Unknown region: ${regionKey}`);

  const url = buildGridUrl(ds.id, ds.variable, bounds, ds.queryStride, date);
  const json = await fetchWithTimeout(url);
  const grid = parseGrid(json, ds.variable);
  if (!grid) throw new Error(`No chlorophyll data for ${regionKey}`);

  cache.set(cacheKey, grid, ds.ttlMinutes);
  return grid;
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
