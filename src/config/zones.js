// Known productive fishing zones across the Atlantic
// Each zone has subRegion for batch ERDDAP queries and structureType for scoring

export const PRODUCTIVE_ZONES = [
  // === US ATLANTIC - NEW ENGLAND / SOUTHERN NEW ENGLAND ===
  // Classic grounds for boats out of CT / RI / Montauk
  { id: 'coxes-ledge', lat: 41.05, lng: -71.05, name: 'Coxes Ledge', depth: '30-60m', region: 'us', subRegion: 'new-england', structureType: 'bank', depthNumeric: [30, 60] },
  { id: 'the-dump', lat: 40.75, lng: -71.75, name: 'The Dump', depth: '50-90m', region: 'us', subRegion: 'new-england', structureType: 'shelf', depthNumeric: [50, 90] },
  { id: 'block-canyon', lat: 39.85, lng: -71.35, name: 'Block Canyon', depth: '100-500m', region: 'us', subRegion: 'new-england', structureType: 'canyon', depthNumeric: [100, 500] },
  { id: 'atlantis-canyon', lat: 39.92, lng: -70.23, name: 'Atlantis Canyon', depth: '100-500m', region: 'us', subRegion: 'new-england', structureType: 'canyon', depthNumeric: [100, 500] },
  { id: 'veatch-canyon', lat: 39.92, lng: -69.58, name: 'Veatch Canyon', depth: '100-500m', region: 'us', subRegion: 'new-england', structureType: 'canyon', depthNumeric: [100, 500] },
  { id: 'hydrographer-canyon', lat: 40.00, lng: -69.00, name: 'Hydrographer Canyon', depth: '100-500m', region: 'us', subRegion: 'new-england', structureType: 'canyon', depthNumeric: [100, 500] },
  { id: 'oceanographer-canyon', lat: 39.80, lng: -69.50, name: 'Oceanographer Canyon', depth: '100-400m', region: 'us', subRegion: 'new-england', structureType: 'canyon', depthNumeric: [100, 400] },
  { id: 'georges-bank', lat: 40.40, lng: -67.80, name: 'Georges Bank', depth: '50-150m', region: 'us', subRegion: 'new-england', structureType: 'bank', depthNumeric: [50, 150] },
  { id: 'lydonia-canyon', lat: 39.95, lng: -68.50, name: 'Lydonia Canyon', depth: '100-300m', region: 'us', subRegion: 'new-england', structureType: 'canyon', depthNumeric: [100, 300] },
  { id: 'northeast-channel', lat: 41.10, lng: -66.20, name: 'Northeast Channel', depth: '200-400m', region: 'us', subRegion: 'new-england', structureType: 'channel', depthNumeric: [200, 400] },
  { id: 'great-south-channel', lat: 40.50, lng: -68.00, name: 'Great South Channel', depth: '50-200m', region: 'us', subRegion: 'new-england', structureType: 'channel', depthNumeric: [50, 200] },

  // === US ATLANTIC - MID-ATLANTIC ===
  { id: 'hudson-canyon', lat: 39.00, lng: -72.50, name: 'Hudson Canyon', depth: '100-500m', region: 'us', subRegion: 'mid-atlantic', structureType: 'canyon', depthNumeric: [100, 500] },
  { id: 'wilmington-canyon', lat: 38.50, lng: -73.00, name: 'Wilmington Canyon', depth: '100-400m', region: 'us', subRegion: 'mid-atlantic', structureType: 'canyon', depthNumeric: [100, 400] },
  { id: 'baltimore-canyon', lat: 37.90, lng: -73.80, name: 'Baltimore Canyon', depth: '100-400m', region: 'us', subRegion: 'mid-atlantic', structureType: 'canyon', depthNumeric: [100, 400] },
  { id: 'washington-canyon', lat: 37.40, lng: -74.20, name: 'Washington Canyon', depth: '100-300m', region: 'us', subRegion: 'mid-atlantic', structureType: 'canyon', depthNumeric: [100, 300] },
  { id: 'norfolk-canyon', lat: 37.00, lng: -74.40, name: 'Norfolk Canyon', depth: '100-400m', region: 'us', subRegion: 'mid-atlantic', structureType: 'canyon', depthNumeric: [100, 400] },
  { id: 'toms-canyon', lat: 38.80, lng: -72.80, name: 'Toms Canyon', depth: '100-300m', region: 'us', subRegion: 'mid-atlantic', structureType: 'canyon', depthNumeric: [100, 300] },
  { id: 'spencer-canyon', lat: 38.20, lng: -73.50, name: 'Spencer Canyon', depth: '100-300m', region: 'us', subRegion: 'mid-atlantic', structureType: 'canyon', depthNumeric: [100, 300] },

  // === US ATLANTIC - SOUTHEAST / GULF STREAM ===
  { id: 'the-point-hatteras', lat: 35.50, lng: -74.50, name: 'The Point (Hatteras)', depth: '50-200m', region: 'us', subRegion: 'southeast', structureType: 'shelf', depthNumeric: [50, 200] },
  { id: 'big-rock', lat: 34.20, lng: -76.00, name: 'Big Rock', depth: '100-300m', region: 'us', subRegion: 'southeast', structureType: 'shelf', depthNumeric: [100, 300] },
  { id: 'the-steeples', lat: 33.50, lng: -76.50, name: 'The Steeples', depth: '100-400m', region: 'us', subRegion: 'southeast', structureType: 'shelf', depthNumeric: [100, 400] },
  { id: 'charleston-bump', lat: 32.00, lng: -78.50, name: 'Charleston Bump', depth: '200-500m', region: 'us', subRegion: 'southeast', structureType: 'bump', depthNumeric: [200, 500] },
  { id: 'georgetown-hole', lat: 31.00, lng: -79.00, name: 'Georgetown Hole', depth: '100-300m', region: 'us', subRegion: 'southeast', structureType: 'canyon', depthNumeric: [100, 300] },
  { id: 'the-humps', lat: 28.50, lng: -79.80, name: 'The Humps', depth: '100-200m', region: 'us', subRegion: 'southeast', structureType: 'bump', depthNumeric: [100, 200] },
  { id: 'palm-beach-dropoff', lat: 26.50, lng: -79.50, name: 'Palm Beach Drop-off', depth: '100-300m', region: 'us', subRegion: 'southeast', structureType: 'dropoff', depthNumeric: [100, 300] },

  // === US ATLANTIC - FLORIDA / BAHAMAS ===
  { id: 'miami-blue-water', lat: 25.00, lng: -79.50, name: 'Miami Blue Water', depth: '200-400m', region: 'us', subRegion: 'florida', structureType: 'open', depthNumeric: [200, 400] },
  { id: 'key-west-grounds', lat: 24.50, lng: -81.00, name: 'Key West Grounds', depth: '100-300m', region: 'us', subRegion: 'florida', structureType: 'shelf', depthNumeric: [100, 300] },
  { id: 'bimini-edge', lat: 25.80, lng: -79.00, name: 'Bimini Edge', depth: '300-600m', region: 'us', subRegion: 'florida', structureType: 'dropoff', depthNumeric: [300, 600] },

  // === EUROPEAN - IRELAND ===
  { id: 'porcupine-bank', lat: 52.50, lng: -13.50, name: 'Porcupine Bank', depth: '200-500m', region: 'eu', subRegion: 'ireland', structureType: 'bank', depthNumeric: [200, 500] },
  { id: 'porcupine-bank-south', lat: 52.00, lng: -14.00, name: 'Porcupine Bank South', depth: '150-400m', region: 'eu', subRegion: 'ireland', structureType: 'bank', depthNumeric: [150, 400] },
  { id: 'celtic-sea-shelf', lat: 50.50, lng: -10.50, name: 'Celtic Sea Shelf', depth: '100-200m', region: 'eu', subRegion: 'ireland', structureType: 'shelf', depthNumeric: [100, 200] },
  { id: 'celtic-shelf-edge', lat: 51.00, lng: -11.00, name: 'Celtic Shelf Edge', depth: '150-300m', region: 'eu', subRegion: 'ireland', structureType: 'shelf', depthNumeric: [150, 300] },
  { id: 'rockall-trough', lat: 55.00, lng: -14.00, name: 'Rockall Trough', depth: '500-1000m', region: 'eu', subRegion: 'ireland', structureType: 'canyon', depthNumeric: [500, 1000] },
  { id: 'rockall-east', lat: 54.50, lng: -13.00, name: 'Rockall East', depth: '300-600m', region: 'eu', subRegion: 'ireland', structureType: 'open', depthNumeric: [300, 600] },
  { id: 'west-ireland', lat: 53.50, lng: -12.00, name: 'West Ireland', depth: '100-200m', region: 'eu', subRegion: 'ireland', structureType: 'shelf', depthNumeric: [100, 200] },
  { id: 'donegal-shelf', lat: 54.00, lng: -11.50, name: 'Donegal Shelf', depth: '80-150m', region: 'eu', subRegion: 'ireland', structureType: 'shelf', depthNumeric: [80, 150] },

  // === EUROPEAN - BAY OF BISCAY ===
  { id: 'bay-of-biscay', lat: 47.50, lng: -8.00, name: 'Bay of Biscay', depth: '100-300m', region: 'eu', subRegion: 'biscay', structureType: 'open', depthNumeric: [100, 300] },
  { id: 'biscay-shelf', lat: 46.50, lng: -6.00, name: 'Biscay Shelf', depth: '50-150m', region: 'eu', subRegion: 'biscay', structureType: 'shelf', depthNumeric: [50, 150] },
  { id: 'goban-spur', lat: 48.50, lng: -9.50, name: 'Goban Spur', depth: '200-400m', region: 'eu', subRegion: 'biscay', structureType: 'shelf', depthNumeric: [200, 400] },
  { id: 'southwest-approaches', lat: 49.50, lng: -11.00, name: 'Southwest Approaches', depth: '150-300m', region: 'eu', subRegion: 'biscay', structureType: 'shelf', depthNumeric: [150, 300] },
  { id: 'santander-canyon', lat: 45.50, lng: -4.00, name: 'Santander Canyon', depth: '200-500m', region: 'eu', subRegion: 'biscay', structureType: 'canyon', depthNumeric: [200, 500] },
];

// Regional bounding boxes for batch ERDDAP queries
export const REGION_BOUNDS = {
  'new-england':  { latMin: 39.3, latMax: 42.0, lonMin: -72.6, lonMax: -66.0 },
  'mid-atlantic': { latMin: 36.5, latMax: 39.5, lonMin: -75.0, lonMax: -72.0 },
  'southeast':    { latMin: 26.0, latMax: 36.5, lonMin: -80.5, lonMax: -74.0 },
  'florida':      { latMin: 24.0, latMax: 26.5, lonMin: -82.0, lonMax: -78.5 },
  'ireland':      { latMin: 50.0, latMax: 56.0, lonMin: -15.0, lonMax: -8.0 },
  'biscay':       { latMin: 44.5, latMax: 50.0, lonMin: -12.0, lonMax: -2.0 },
};

// Get unique active subRegions from zones
export function getActiveRegions(zones) {
  return [...new Set(zones.map(z => z.subRegion))];
}

// Region keys map to zone subRegions — loading all six Atlantic regions at
// once was slow, so the app works in one slice at a time.
const REGION_SUBREGIONS = {
  'us-ne': ['new-england', 'mid-atlantic'],
  'us-se': ['southeast', 'florida'],
  'eu':    ['ireland', 'biscay'],
};

// Filter zones by launch point if set, otherwise by the selected region.
export function filterZones(launchPoint, region = 'us-ne') {
  if (launchPoint) {
    region = regionForPoint(launchPoint.lat, launchPoint.lng);
  }
  const subs = REGION_SUBREGIONS[region];
  if (!subs) return PRODUCTIVE_ZONES;
  return PRODUCTIVE_ZONES.filter(z => subs.includes(z.subRegion));
}

export function regionForPoint(lat, lng) {
  if (lng > -30) return 'eu';
  return lat >= 36.5 ? 'us-ne' : 'us-se';
}
