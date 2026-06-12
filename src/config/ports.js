// Launch point presets — Irish & European ports first (Tom's waters), then US Atlantic

export const PORTS = [

  // Ireland - West Coast
  { name: 'Galway', lat: 53.27, lng: -9.05, group: 'Ireland - West Coast' },
  { name: 'Westport', lat: 53.80, lng: -9.52, group: 'Ireland - West Coast' },
  { name: 'Cahersiveen', lat: 51.84, lng: -10.24, group: 'Ireland - West Coast' },
  { name: 'Portmagee', lat: 51.94, lng: -10.13, group: 'Ireland - West Coast' },
  { name: 'Dingle', lat: 52.27, lng: -9.88, group: 'Ireland - West Coast' },
  { name: 'Killybegs', lat: 54.27, lng: -8.47, group: 'Ireland - West Coast' },

  // Ireland - South Coast
  { name: 'Kinsale', lat: 51.85, lng: -8.30, group: 'Ireland - South Coast' },
  { name: 'Baltimore', lat: 51.70, lng: -9.45, group: 'Ireland - South Coast' },
  { name: 'Castletownbere', lat: 51.63, lng: -9.90, group: 'Ireland - South Coast' },
  { name: 'Dunmore East', lat: 52.10, lng: -7.63, group: 'Ireland - South Coast' },

  // UK - Southwest
  { name: 'Falmouth', lat: 50.15, lng: -5.07, group: 'UK - Southwest' },
  { name: 'Plymouth', lat: 50.37, lng: -4.14, group: 'UK - Southwest' },
  { name: 'Poole', lat: 50.72, lng: -1.98, group: 'UK - Southwest' },

  // France - Brittany/Biscay
  { name: 'Brest', lat: 48.38, lng: -4.50, group: 'France - Brittany/Biscay' },
  { name: 'Lorient', lat: 47.65, lng: -2.75, group: 'France - Brittany/Biscay' },
  { name: 'Saint-Nazaire', lat: 47.10, lng: -2.10, group: 'France - Brittany/Biscay' },

  // Spain - North
  { name: 'A Coruña', lat: 43.37, lng: -8.40, group: 'Spain - North' },
  { name: 'Santander', lat: 43.47, lng: -3.80, group: 'Spain - North' },

  // USA - Connecticut
  { name: 'New Haven, CT', lat: 41.28, lng: -72.90, group: 'USA - Connecticut' },
  { name: 'Guilford, CT', lat: 41.33, lng: -72.53, group: 'USA - Connecticut' },
  { name: 'Clinton, CT', lat: 41.27, lng: -72.35, group: 'USA - Connecticut' },
  { name: 'Old Saybrook, CT', lat: 41.28, lng: -72.19, group: 'USA - Connecticut' },
  { name: 'Niantic, CT', lat: 41.36, lng: -72.10, group: 'USA - Connecticut' },
  { name: 'Waterford, CT', lat: 41.35, lng: -72.08, group: 'USA - Connecticut' },
  { name: 'New London, CT', lat: 41.33, lng: -71.97, group: 'USA - Connecticut' },
  { name: 'Groton, CT', lat: 41.32, lng: -71.91, group: 'USA - Connecticut' },
  { name: 'Mystic, CT', lat: 41.38, lng: -71.83, group: 'USA - Connecticut' },
  { name: 'Noank, CT', lat: 41.33, lng: -71.85, group: 'USA - Connecticut' },
  { name: 'Stamford, CT', lat: 41.04, lng: -73.54, group: 'USA - Connecticut' },
  { name: 'Norwalk, CT', lat: 41.17, lng: -73.19, group: 'USA - Connecticut' },
  { name: 'Westport, CT', lat: 41.18, lng: -73.13, group: 'USA - Connecticut' },
  { name: 'Fairfield, CT', lat: 41.20, lng: -73.02, group: 'USA - Connecticut' },
  { name: 'Bridgeport, CT', lat: 41.16, lng: -73.22, group: 'USA - Connecticut' },

  // USA - New England
  { name: 'Hyannis, MA', lat: 41.52, lng: -70.67, group: 'USA - New England' },
  { name: 'Nantucket, MA', lat: 41.29, lng: -70.10, group: 'USA - New England' },
  { name: 'Point Judith, RI', lat: 41.38, lng: -71.51, group: 'USA - New England' },
  { name: 'Montauk, NY', lat: 41.36, lng: -72.10, group: 'USA - New England' },
  { name: 'Block Island, RI', lat: 40.95, lng: -71.55, group: 'USA - New England' },
  { name: 'Boston, MA', lat: 42.36, lng: -70.92, group: 'USA - New England' },
  { name: 'Gloucester, MA', lat: 42.52, lng: -70.88, group: 'USA - New England' },
  { name: 'Portsmouth, NH', lat: 43.08, lng: -70.74, group: 'USA - New England' },
  { name: 'Portland, ME', lat: 43.66, lng: -70.25, group: 'USA - New England' },

  // USA - Mid-Atlantic
  { name: 'New York/NJ', lat: 40.83, lng: -74.00, group: 'USA - Mid-Atlantic' },
  { name: 'Belmar, NJ', lat: 40.10, lng: -74.02, group: 'USA - Mid-Atlantic' },
  { name: 'Point Pleasant, NJ', lat: 39.95, lng: -74.07, group: 'USA - Mid-Atlantic' },
  { name: 'Atlantic City, NJ', lat: 39.37, lng: -74.42, group: 'USA - Mid-Atlantic' },
  { name: 'Cape May, NJ', lat: 38.78, lng: -75.09, group: 'USA - Mid-Atlantic' },
  { name: 'Ocean City, MD', lat: 38.33, lng: -75.08, group: 'USA - Mid-Atlantic' },
  { name: 'Virginia Beach, VA', lat: 36.93, lng: -76.24, group: 'USA - Mid-Atlantic' },
  { name: 'Oregon Inlet, NC', lat: 35.75, lng: -75.53, group: 'USA - Mid-Atlantic' },
  { name: 'Morehead City, NC', lat: 34.72, lng: -76.67, group: 'USA - Mid-Atlantic' },

  // USA - Southeast
  { name: 'Murrells Inlet, SC', lat: 33.65, lng: -78.92, group: 'USA - Southeast' },
  { name: 'Charleston, SC', lat: 32.78, lng: -79.93, group: 'USA - Southeast' },
  { name: 'St. Simons Island, GA', lat: 31.13, lng: -81.40, group: 'USA - Southeast' },
  { name: 'Jacksonville, FL', lat: 30.40, lng: -81.40, group: 'USA - Southeast' },
  { name: 'Ponce Inlet, FL', lat: 29.07, lng: -80.93, group: 'USA - Southeast' },
  { name: 'Fort Pierce, FL', lat: 27.47, lng: -80.32, group: 'USA - Southeast' },
  { name: 'Palm Beach, FL', lat: 26.78, lng: -80.05, group: 'USA - Southeast' },
  { name: 'Miami, FL', lat: 25.77, lng: -80.13, group: 'USA - Southeast' },
  { name: 'Key West, FL', lat: 24.56, lng: -81.80, group: 'USA - Southeast' },

  // USA - Gulf of Mexico
  { name: 'New Orleans, LA', lat: 29.95, lng: -90.07, group: 'USA - Gulf of Mexico' },
  { name: 'Galveston, TX', lat: 29.31, lng: -94.79, group: 'USA - Gulf of Mexico' },
  { name: 'Port Aransas, TX', lat: 27.84, lng: -97.07, group: 'USA - Gulf of Mexico' },
  { name: 'Pensacola, FL', lat: 30.40, lng: -87.21, group: 'USA - Gulf of Mexico' },
  { name: 'Panama City, FL', lat: 30.23, lng: -85.83, group: 'USA - Gulf of Mexico' },
  { name: 'St. Petersburg, FL', lat: 27.64, lng: -82.73, group: 'USA - Gulf of Mexico' },
];
