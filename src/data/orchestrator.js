// Data orchestrator — coordinates all fetches, manages progress, bridges to scoring
//
// Source strategy per zone:
//  - Zones inside the Marine Institute NEATL model (Irish/Celtic waters):
//    SST, fronts, SSH anomaly, salinity, currents and MLD from one NEATL
//    fetch — which also carries the multi-day forecast for the planner.
//  - Zones outside NEATL (US Atlantic, southern Biscay): SST/fronts from
//    NASA MUR, SSH anomaly + geostrophic currents from global altimetry
//    (both via JSONP); no salinity/MLD available there.
//  - Chlorophyll (gap-filled DINEOF), weather (Open-Meteo) and moon
//    (computed locally) apply everywhere.

import { fetchSSTGrid, fetchChlorophyllGrid, computeSSTFronts, extractValueAtPoint, extractGradientAtPoint } from './erddap.js';
import { fetchNEATL, extractNEATLAtPoint, neatlCovers } from './neatl.js';
import { fetchAltimetry, extractAltimetryAtPoint } from './altimetry.js';
import { fetchWeatherForZones } from './weather.js';
import { calculateMoonPhase } from './moon.js';
import { getActiveRegions } from '@/config/zones.js';
import { emit } from '@/state.js';

// Fetch all data for the given zones
export async function fetchAllData(zones, date = null, onProgress = () => {}) {
  const results = {
    sst: {},
    sstFronts: {},
    chloro: {},
    neatl: null,
    altimetry: {},
    weather: {},
    moon: calculateMoonPhase(date),
  };

  onProgress('moon', 'all', 'done');
  emit('dataSourceStatus', { source: 'moon', status: 'ready' });

  const tasks = [];
  const regions = getActiveRegions(zones);
  // MUR SST only needed for regions with zones the NEATL model doesn't cover
  const murRegions = getActiveRegions(zones.filter(z => !neatlCovers(z.lat, z.lng)));

  // 'cached' when a fetcher served stale data because the live feed failed
  const liveOrCached = (d) => (d && d.stale ? 'cached' : 'ready');

  // NEATL (single fetch for all covered zones, includes forecast days)
  if (zones.some(z => neatlCovers(z.lat, z.lng))) {
    tasks.push(
      fetchNEATL(zones, date)
        .then(data => {
          results.neatl = data;
          onProgress('ocean', 'all', 'done');
          emit('dataSourceStatus', { source: 'oceanmodel', status: liveOrCached(data) });
        })
        .catch(err => {
          console.warn('NEATL fetch failed:', err.message);
          onProgress('ocean', 'all', 'error');
          emit('dataSourceStatus', { source: 'oceanmodel', status: 'error' });
        })
    );
  }

  // Altimetry SSH + currents for regions with zones outside NEATL
  for (const region of getActiveRegions(zones.filter(z => !neatlCovers(z.lat, z.lng)))) {
    tasks.push(
      fetchAltimetry(region, date)
        .then(data => {
          results.altimetry[region] = data;
          onProgress('ocean', region, 'done');
          emit('dataSourceStatus', { source: 'oceanmodel', status: liveOrCached(data) });
        })
        .catch(err => {
          console.warn(`Altimetry fetch failed for ${region}:`, err.message);
          onProgress('ocean', region, 'error');
          emit('dataSourceStatus', { source: 'oceanmodel', status: 'error' });
        })
    );
  }

  // SST grids (per region, NASA MUR via JSONP)
  for (const region of murRegions) {
    tasks.push(
      fetchSSTGrid(region, date)
        .then(grid => {
          results.sst[region] = grid;
          results.sstFronts[region] = computeSSTFronts(grid);
          onProgress('sst', region, 'done');
          emit('dataSourceStatus', { source: 'sst', status: liveOrCached(grid) });
        })
        .catch(err => {
          console.warn(`SST fetch failed for ${region}:`, err.message);
          onProgress('sst', region, 'error');
          emit('dataSourceStatus', { source: 'sst', status: 'error', error: err.message });
        })
    );
  }
  if (murRegions.length === 0) {
    // NEATL supplies SST for every active zone
    onProgress('sst', 'all', 'done');
    emit('dataSourceStatus', { source: 'sst', status: 'ready' });
  }

  // Chlorophyll grids (per region)
  for (const region of regions) {
    tasks.push(
      fetchChlorophyllGrid(region, date)
        .then(grid => {
          results.chloro[region] = grid;
          onProgress('chloro', region, 'done');
          emit('dataSourceStatus', { source: 'chlorophyll', status: liveOrCached(grid) });
        })
        .catch(err => {
          console.warn(`Chlorophyll fetch failed for ${region}:`, err.message);
          onProgress('chloro', region, 'error');
          emit('dataSourceStatus', { source: 'chlorophyll', status: 'error' });
        })
    );
  }

  // Weather data (all zones at once)
  tasks.push(
    fetchWeatherForZones(zones)
      .then(data => {
        results.weather = data;
        onProgress('weather', 'all', 'done');
        emit('dataSourceStatus', { source: 'weather', status: 'ready' });
      })
      .catch(err => {
        console.warn('Weather fetch failed:', err.message);
        onProgress('weather', 'all', 'error');
        emit('dataSourceStatus', { source: 'weather', status: 'error' });
      })
  );

  // Wait for all, but don't let a hanging optional source hold the whole UI
  // hostage: after a soft deadline, score with whatever has arrived. Stragglers
  // still resolve in the background and update their status dots; their data is
  // picked up on the next run (or from cache).
  const SOFT_DEADLINE = 18000;
  await Promise.race([
    Promise.allSettled(tasks),
    new Promise(r => setTimeout(r, SOFT_DEADLINE)),
  ]);

  return results;
}

// Extract all data values for a single zone from the fetched results.
// dayIdx selects a NEATL forecast day (0 = selected/current day); dateStr is
// the date that day represents, for month/moon context.
export function extractZoneData(zone, allData, dayIdx = 0, dateStr = null) {
  const region = zone.subRegion;
  const useNEATL = allData.neatl && neatlCovers(zone.lat, zone.lng);
  // Whether the NEATL model genuinely has this forecast day (extraction
  // clamps to its last day otherwise)
  const neatlHasDay = useNEATL && dayIdx < (allData.neatl.byTime?.length || 0);

  let sst = null, sstGradient = null, sshAnomaly = null,
    salinity = null, currentSpeed = null, mld = null;

  if (useNEATL) {
    ({ sst, sstGradient, sshAnomaly, salinity, currentSpeed, mld } =
      extractNEATLAtPoint(allData.neatl, dayIdx, zone.lat, zone.lng));
  }

  // MUR fallback for zones NEATL doesn't cover (or if NEATL failed)
  if (sst === null) {
    const sstGrid = allData.sst[region];
    sst = sstGrid ? extractValueAtPoint(sstGrid, zone.lat, zone.lng) : null;
    const frontGrid = allData.sstFronts[region];
    sstGradient = frontGrid ? extractGradientAtPoint(frontGrid, zone.lat, zone.lng) : null;
  }

  // Altimetry SSH/currents where the NEATL model didn't supply them
  if (sshAnomaly === null && currentSpeed === null && allData.altimetry[region]) {
    ({ sshAnomaly, currentSpeed } = extractAltimetryAtPoint(allData.altimetry[region], zone.lat, zone.lng));
  }

  // Chlorophyll
  const chloroGrid = allData.chloro[region];
  const chlorophyll = chloroGrid ? extractValueAtPoint(chloroGrid, zone.lat, zone.lng) : null;

  // Weather — current conditions for day 0, daily forecast for later days
  const weather = allData.weather[zone.id] || {};
  let windSpeedKnots = weather.windSpeedKnots ?? null;
  let waveHeight = weather.waveHeight ?? null;
  let pressureChange3h = weather.pressureChange3h ?? null;
  let oceanForecastUsed = false;
  if (dayIdx > 0) {
    const fc = (weather.dailyForecast || []).find(d => d.date === dateStr)
      || (weather.dailyForecast || [])[dayIdx];
    windSpeedKnots = fc?.windMaxKnots ?? null;
    waveHeight = fc?.waveMax ?? null;
    pressureChange3h = null; // trend only meaningful for "now"

    // For days the NEATL model doesn't reach, prefer the Copernicus-based
    // forecast (via Open-Meteo) over holding day-0 observations static
    if (!neatlHasDay && fc) {
      if (fc.sst != null) { sst = fc.sst; oceanForecastUsed = true; }
      if (fc.currentSpeed != null) { currentSpeed = fc.currentSpeed; oceanForecastUsed = true; }
    }
  }

  const moon = dateStr ? calculateMoonPhase(dateStr) : allData.moon;
  const month = (dateStr ? new Date(`${dateStr}T12:00:00Z`) : new Date()).getUTCMonth() + 1;

  return {
    sst,
    sstGradient,
    sshAnomaly,
    chlorophyll,
    currentSpeed,
    salinity,
    mld,
    windSpeedKnots,
    pressureChange3h,
    waveHeight,
    moonIllumination: moon?.illumination ?? null,
    month,
    // True when this day's ocean state is genuinely current: day-0
    // observations, a NEATL forecast day, or the Copernicus forecast —
    // false only when day-0 data is being held static for a future day
    oceanLive: dayIdx === 0 || neatlHasDay || oceanForecastUsed,
    // Raw weather/moon for display
    weather,
    moon,
  };
}
