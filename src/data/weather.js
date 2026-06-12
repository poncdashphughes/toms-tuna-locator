// Open-Meteo Marine & Weather API — wind, waves, pressure

import { EXTERNAL_APIS } from '@/config/datasources.js';
import { cache } from './cache.js';

const FETCH_TIMEOUT = 10000;

async function fetchJSON(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT);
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

// Fetch marine weather for a batch of zone coordinates
// Open-Meteo supports comma-separated lat/lon arrays
export async function fetchWeatherForZones(zones) {
  if (!zones || zones.length === 0) return {};

  const cacheKey = `weather_${zones.map(z => z.id).join('_')}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const results = {};

  // Batch in groups of 10 (Open-Meteo limit)
  const batchSize = 10;
  for (let i = 0; i < zones.length; i += batchSize) {
    const batch = zones.slice(i, i + batchSize);
    const lats = batch.map(z => z.lat).join(',');
    const lons = batch.map(z => z.lng).join(',');

    try {
      // Marine data (waves)
      const marineUrl = `${EXTERNAL_APIS.openMeteoMarine}?latitude=${lats}&longitude=${lons}&current=wave_height,wave_period,wave_direction,swell_wave_height`;
      const marineData = await fetchJSON(marineUrl);

      // Weather data (wind, pressure)
      const weatherUrl = `${EXTERNAL_APIS.openMeteoWeather}?latitude=${lats}&longitude=${lons}&current=wind_speed_10m,wind_direction_10m,wind_gusts_10m,surface_pressure&hourly=surface_pressure&forecast_hours=6`;
      const weatherData = await fetchJSON(weatherUrl);

      // Parse results — Open-Meteo returns array when multiple coords
      batch.forEach((zone, idx) => {
        const marine = Array.isArray(marineData) ? marineData[idx] : marineData;
        const weather = Array.isArray(weatherData) ? weatherData[idx] : weatherData;

        const mc = marine?.current || {};
        const wc = weather?.current || {};

        // Calculate pressure trend from hourly data
        let pressureChange3h = null;
        const hourly = weather?.hourly?.surface_pressure;
        if (hourly && hourly.length >= 4) {
          pressureChange3h = hourly[3] - hourly[0];
        }

        results[zone.id] = {
          waveHeight: mc.wave_height ?? null,
          wavePeriod: mc.wave_period ?? null,
          waveDirection: mc.wave_direction ?? null,
          swellHeight: mc.swell_wave_height ?? null,
          windSpeed: wc.wind_speed_10m ?? null,     // km/h
          windSpeedKnots: wc.wind_speed_10m ? wc.wind_speed_10m * 0.539957 : null, // convert to knots
          windDirection: wc.wind_direction_10m ?? null,
          windGusts: wc.wind_gusts_10m ?? null,
          pressure: wc.surface_pressure ?? null,     // hPa
          pressureChange3h,
        };
      });

      // Stagger requests
      if (i + batchSize < zones.length) {
        await new Promise(r => setTimeout(r, 100));
      }
    } catch (err) {
      console.warn('Weather fetch failed for batch:', err.message);
      batch.forEach(zone => {
        results[zone.id] = {
          waveHeight: null, wavePeriod: null, waveDirection: null, swellHeight: null,
          windSpeed: null, windSpeedKnots: null, windDirection: null, windGusts: null,
          pressure: null, pressureChange3h: null,
        };
      });
    }
  }

  cache.set(cacheKey, results, 60); // 1 hour cache
  return results;
}
