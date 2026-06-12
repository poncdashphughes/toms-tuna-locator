// Reactive state store with pub/sub event bus

const listeners = new Map();

export const state = {
  species: 'bluefin',
  region: 'us-ne',         // 'us-ne' | 'us-se' | 'eu' — zone set when no launch point
  launchPoint: null,       // { lat, lng, name }
  date: null,              // null = latest; supports up to +2 days (forecast)
  layers: { sst: true, chlorophyll: false, bathymetry: false, hotspots: true },
  opacities: { sst: 0.7, chlorophyll: 0.7, bathymetry: 0.5 },
  useFahrenheit: false,
  dataStatus: {},          // keyed by source name: 'loading'|'ready'|'error'|'cached'
  scoredZones: [],         // output of scoring engine
  rawData: {},             // fetched grid data by region
  weatherData: {},         // weather data by zone id
  moonData: null,          // current moon phase info
};

export function subscribe(event, callback) {
  if (!listeners.has(event)) listeners.set(event, []);
  listeners.get(event).push(callback);
  return () => {
    const cbs = listeners.get(event);
    if (cbs) listeners.set(event, cbs.filter(cb => cb !== callback));
  };
}

export function emit(event, data) {
  const cbs = listeners.get(event);
  if (cbs) cbs.forEach(cb => cb(data));
}

// Helper to update state and emit change
export function updateState(key, value) {
  state[key] = value;
  emit(`${key}Changed`, value);
  emit('stateChanged', { key, value });
}
