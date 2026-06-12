// Species temperature, chlorophyll, salinity, and current preferences
// Based on peer-reviewed research on tuna habitat preferences

export const SPECIES_PREFS = {
  bluefin: {
    name: 'Atlantic Bluefin',
    emoji: '🔵',
    sst: { min: 14, max: 20, optimal: 17 },
    chlorophyll: { min: 0.2, max: 1.5, optimal: 0.5 },
    salinity: { min: 33.5, max: 36.0 },
    currentSpeed: { min: 0.1, max: 0.8 },
    depth: 'surface-200m',
    depthPreference: [0, 200],
    seasonalPeak: [6, 7, 8, 9, 10, 11], // Jun-Nov
    migrationNotes: 'Giants arrive NE US Jun-Nov; EU waters Jul-Nov',
  },
  yellowfin: {
    name: 'Yellowfin',
    emoji: '🟡',
    sst: { min: 20, max: 28, optimal: 24 },
    chlorophyll: { min: 0.1, max: 1.0, optimal: 0.3 },
    salinity: { min: 34.0, max: 36.5 },
    currentSpeed: { min: 0.15, max: 1.0 },
    depth: 'surface-100m',
    depthPreference: [0, 100],
    seasonalPeak: [5, 6, 7, 8, 9, 10], // May-Oct
    migrationNotes: 'Year-round in tropics; NE US summer visits',
  },
  bigeye: {
    name: 'Bigeye',
    emoji: '🟤',
    sst: { min: 17, max: 22, optimal: 19.5 },
    chlorophyll: { min: 0.2, max: 1.2, optimal: 0.4 },
    salinity: { min: 34.5, max: 35.5 },
    currentSpeed: { min: 0.15, max: 0.8 },
    depth: '100-300m',
    depthPreference: [100, 300],
    seasonalPeak: [6, 7, 8, 9, 10], // Jun-Oct
    migrationNotes: 'Deep divers; surface at night, forage at depth by day',
  },
  albacore: {
    name: 'Albacore',
    emoji: '⚪',
    sst: { min: 15, max: 21, optimal: 18 },
    chlorophyll: { min: 0.3, max: 2.0, optimal: 0.6 },
    salinity: { min: 34.0, max: 36.0 },
    currentSpeed: { min: 0.1, max: 0.6 },
    depth: 'surface-150m',
    depthPreference: [0, 150],
    seasonalPeak: [7, 8, 9, 10], // Jul-Oct
    migrationNotes: 'Bay of Biscay summer; NE Atlantic shelf edge',
  },
};
