// Open-Meteo Marine & Weather API — current wind/waves/pressure plus a
// 7-day daily forecast per zone (drives the trip planner).

import { EXTERNAL_APIS } from '@/config/datasources.js';
import { cache } from './cache.js';

const FETCH_TIMEOUT = 10000;
const FORECAST_DAYS = 7;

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

const KMH_TO_KNOTS = 0.539957;

// Fetch marine weather for a batch of zone coordinates
// Open-Meteo supports comma-separated lat/lon arrays
export async function fetchWeatherForZones(zones) {
  if (!zones || zones.length === 0) return {};

  // v2: cache shape includes forecast SST/currents
  const cacheKey = `weather_v2_${zones.map(z => z.id).join('_')}`;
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
      // Marine data — current waves + daily max + hourly forecast SST and
      // currents (Open-Meteo re-serves the Copernicus global ocean model,
      // giving free multi-day ocean forecasts where NEATL doesn't reach)
      const marineUrl = `${EXTERNAL_APIS.openMeteoMarine}?latitude=${lats}&longitude=${lons}` +
        `&current=wave_height,wave_period,wave_direction,swell_wave_height` +
        `&daily=wave_height_max` +
        `&hourly=sea_surface_temperature,ocean_current_velocity` +
        `&forecast_days=${FORECAST_DAYS}&timezone=UTC`;
      const marineData = await fetchJSON(marineUrl);

      // Weather data (wind, pressure) — current + hourly pressure + daily max wind
      const weatherUrl = `${EXTERNAL_APIS.openMeteoWeather}?latitude=${lats}&longitude=${lons}` +
        `&current=wind_speed_10m,wind_direction_10m,wind_gusts_10m,surface_pressure` +
        `&hourly=surface_pressure&forecast_hours=6` +
        `&daily=wind_speed_10m_max,wind_gusts_10m_max&forecast_days=${FORECAST_DAYS}&timezone=UTC`;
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

        // Daily forecast — aligned arrays of date / wind / gusts / waves,
        // plus ocean model SST and current speed sampled at noon UTC
        const wDaily = weather?.daily || {};
        const mDaily = marine?.daily || {};
        const mHourly = marine?.hourly || {};
        const noonIdx = (dateStr) => (mHourly.time || []).indexOf(`${dateStr}T12:00`);
        const dailyForecast = (wDaily.time || []).map((dateStr, d) => {
          const h = noonIdx(dateStr);
          const sst = h >= 0 ? mHourly.sea_surface_temperature?.[h] ?? null : null;
          const curKmh = h >= 0 ? mHourly.ocean_current_velocity?.[h] ?? null : null;
          return {
            date: dateStr,
            windMaxKnots: wDaily.wind_speed_10m_max?.[d] != null ? wDaily.wind_speed_10m_max[d] * KMH_TO_KNOTS : null,
            gustMaxKnots: wDaily.wind_gusts_10m_max?.[d] != null ? wDaily.wind_gusts_10m_max[d] * KMH_TO_KNOTS : null,
            waveMax: mDaily.wave_height_max?.[d] ?? null,
            sst,
            currentSpeed: curKmh != null ? curKmh / 3.6 : null, // km/h -> m/s
          };
        });

        results[zone.id] = {
          waveHeight: mc.wave_height ?? null,
          wavePeriod: mc.wave_period ?? null,
          waveDirection: mc.wave_direction ?? null,
          swellHeight: mc.swell_wave_height ?? null,
          windSpeed: wc.wind_speed_10m ?? null,     // km/h
          windSpeedKnots: wc.wind_speed_10m != null ? wc.wind_speed_10m * KMH_TO_KNOTS : null,
          windDirection: wc.wind_direction_10m ?? null,
          windGusts: wc.wind_gusts_10m ?? null,
          pressure: wc.surface_pressure ?? null,     // hPa
          pressureChange3h,
          dailyForecast,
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
          pressure: null, pressureChange3h: null, dailyForecast: [],
        };
      });
    }
  }

  cache.set(cacheKey, results, 60); // 1 hour cache
  return results;
}
