// Optional CMEMS (Copernicus Marine Service) integration
// Adds SSH (Sea Surface Height) WMS layer for eddy detection

import L from 'leaflet';

// CMEMS WMS endpoint for sea level anomaly
const CMEMS_WMS = 'https://nrt.cmems-du.eu/thredds/wms/dataset-duacs-nrt-global-merged-allsat-phy-l4';

export function createCMEMSLayer(credentials) {
  if (!credentials || !credentials.username || !credentials.password) return null;

  // CMEMS WMS supports basic auth via URL params or headers
  // Note: CORS may be an issue with CMEMS WMS from browser
  // This is a best-effort integration
  try {
    const layer = L.tileLayer.wms(CMEMS_WMS, {
      layers: 'sea_surface_height_above_geoid',
      format: 'image/png',
      transparent: true,
      version: '1.3.0',
      crs: L.CRS.EPSG4326,
      // Basic auth headers would need a proxy in production
    });

    return layer;
  } catch (err) {
    console.warn('CMEMS layer creation failed:', err.message);
    return null;
  }
}

export function hasCMEMS(state) {
  return !!(state.cmemsCredentials?.username && state.cmemsCredentials?.password);
}
