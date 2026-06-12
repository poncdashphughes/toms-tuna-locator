// Data orchestrator — coordinates all fetches, manages progress, bridges to scoring

import { fetchSSTGrid, fetchChlorophyllGrid, computeSSTFronts, extractValueAtPoint, extractGradientAtPoint } from './erddap.js';
import { fetchHYCOMData, extractHYCOMAtPoint } from './hycom.js';
import { fetchWeatherForZones } from './weather.js';
import { fetchMoonPhase } from './moon.js';
import { getActiveRegions } from '@/config/zones.js';
import { state, updateState, emit } from '@/state.js';

// Fetch all data for the given zones and run scoring
export async function fetchAllData(zones, date = null, onProgress = () => {}) {
  const regions = getActiveRegions(zones);
  const results = {
    sst: {},
    sstFronts: {},
    chloro: {},
    hycom: {},
    weather: {},
    moon: null,
  };

  const tasks = [];

  // SST grids (per region)
  for (const region of regions) {
    tasks.push(
      fetchSSTGrid(region, date)
        .then(grid => {
          results.sst[region] = grid;
          results.sstFronts[region] = computeSSTFronts(grid);
          onProgress('sst', region, 'done');
          emit('dataSourceStatus', { source: 'sst', status: 'ready' });
        })
        .catch(err => {
          console.warn(`SST fetch failed for ${region}:`, err.message);
          onProgress('sst', region, 'error');
          emit('dataSourceStatus', { source: 'sst', status: 'error', error: err.message });
        })
    );
  }

  // Chlorophyll grids (per region)
  for (const region of regions) {
    tasks.push(
      fetchChlorophyllGrid(region, date)
        .then(grid => {
          results.chloro[region] = grid;
          onProgress('chloro', region, 'done');
          emit('dataSourceStatus', { source: 'chlorophyll', status: 'ready' });
        })
        .catch(err => {
          console.warn(`Chlorophyll fetch failed for ${region}:`, err.message);
          onProgress('chloro', region, 'error');
          emit('dataSourceStatus', { source: 'chlorophyll', status: 'error' });
        })
    );
  }

  // HYCOM data (per region) — stagger slightly to be respectful
  for (const region of regions) {
    tasks.push(
      new Promise(r => setTimeout(r, 100)).then(() =>
        fetchHYCOMData(region, date)
          .then(data => {
            results.hycom[region] = data;
            onProgress('hycom', region, 'done');
            emit('dataSourceStatus', { source: 'hycom', status: 'ready' });
          })
          .catch(err => {
            console.warn(`HYCOM fetch failed for ${region}:`, err.message);
            onProgress('hycom', region, 'error');
            emit('dataSourceStatus', { source: 'hycom', status: 'error' });
          })
      )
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

  // Moon phase
  tasks.push(
    fetchMoonPhase(date)
      .then(data => {
        results.moon = data;
        onProgress('moon', 'all', 'done');
        emit('dataSourceStatus', { source: 'moon', status: 'ready' });
      })
      .catch(err => {
        console.warn('Moon fetch failed:', err.message);
        onProgress('moon', 'all', 'error');
      })
  );

  // Wait for all (allSettled so one failure doesn't block others)
  await Promise.allSettled(tasks);

  return results;
}

// Extract all data values for a single zone from the fetched results
export function extractZoneData(zone, allData) {
  const region = zone.subRegion;

  // SST
  const sstGrid = allData.sst[region];
  const sst = sstGrid ? extractValueAtPoint(sstGrid, zone.lat, zone.lng) : null;

  // SST front (gradient)
  const frontGrid = allData.sstFronts[region];
  const sstGradient = frontGrid ? extractGradientAtPoint(frontGrid, zone.lat, zone.lng) : null;

  // Chlorophyll
  const chloroGrid = allData.chloro[region];
  const chlorophyll = chloroGrid ? extractValueAtPoint(chloroGrid, zone.lat, zone.lng) : null;

  // HYCOM
  const hycomData = allData.hycom[region];
  const hycom = hycomData ? extractHYCOMAtPoint(hycomData, zone.lat, zone.lng) : { currentSpeed: null, salinity: null };

  // Weather
  const weather = allData.weather[zone.id] || {};

  // Moon
  const moon = allData.moon;

  return {
    sst,
    sstGradient,
    chlorophyll,
    currentSpeed: hycom.currentSpeed,
    salinity: hycom.salinity,
    mld: null, // MLD would require depth-profile query — future enhancement
    windSpeedKnots: weather.windSpeedKnots ?? null,
    pressureChange3h: weather.pressureChange3h ?? null,
    waveHeight: weather.waveHeight ?? null,
    moonIllumination: moon?.illumination ?? null,
    month: new Date().getMonth() + 1,
    // Raw weather for display
    weather,
    moon,
  };
}
