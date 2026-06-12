// API endpoints and dataset configurations for all data sources
//
// NOAA ERDDAP servers do not send CORS headers, so griddap JSON must be
// fetched via JSONP (&.jsonp=cb — verified supported). The Irish Marine
// Institute ERDDAP sends Access-Control-Allow-Origin: * so plain fetch works.

export const ERDDAP_COASTWATCH = 'https://coastwatch.noaa.gov/erddap';
export const ERDDAP_PFEG = 'https://coastwatch.pfeg.noaa.gov/erddap';
export const ERDDAP_MARINE_IE = 'https://erddap.marine.ie/erddap';

export const DATASETS = {
  sst: {
    id: 'jplMURSST41',
    base: ERDDAP_PFEG,
    variable: 'analysed_sst',
    wmsBaseUrl: `${ERDDAP_PFEG}/wms/jplMURSST41/request`,
    wmsLayer: 'jplMURSST41:analysed_sst',
    queryStride: 10, // 0.01 deg native — sample ~0.1 deg
    transport: 'jsonp',
    ttlMinutes: 360,
    title: 'Sea Surface Temperature (NASA MUR)',
  },
  chlorophyll: {
    // Gap-filled DINEOF multi-sensor product — cloud-free, essential for
    // Irish skies. Native 9km; no stride needed.
    id: 'noaacwNPPN20VIIRSDINEOFDaily',
    base: ERDDAP_COASTWATCH,
    variable: 'chlor_a',
    hasAltitude: true,      // dataset has a length-1 altitude dimension
    latDescending: true,    // latitude axis runs north -> south
    wmsBaseUrl: `${ERDDAP_COASTWATCH}/wms/noaacwNPPN20VIIRSDINEOFDaily/request`,
    wmsLayer: 'noaacwNPPN20VIIRSDINEOFDaily:chlor_a',
    queryStride: 1,
    transport: 'jsonp',
    ttlMinutes: 360,
    title: 'Chlorophyll-a (gap-filled DINEOF)',
  },
  bathymetry: {
    wmsOnly: true,
    wmsBaseUrl: 'https://ows.emodnet-bathymetry.eu/wms',
    wmsLayer: 'emodnet:mean_atlas_land',
    title: 'Bathymetry (EMODnet)',
  },
  // Global altimetry products — real SSH anomalies and geostrophic surface
  // currents for waters the NEATL model doesn't cover (US Atlantic).
  // 0.25 deg, ~1-2 day lag, nowcast only.
  altimetrySSH: {
    id: 'noaacwBLENDEDsshDaily',
    base: ERDDAP_COASTWATCH,
    variable: 'sla', // meters
    transport: 'jsonp',
    ttlMinutes: 360,
    title: 'SSH Anomaly (altimetry)',
  },
  altimetryCurrents: {
    id: 'noaacwBLENDEDNRTcurrentsDaily',
    base: ERDDAP_COASTWATCH,
    variables: ['u_current', 'v_current'], // m/s
    transport: 'jsonp',
    ttlMinutes: 360,
    title: 'Surface Currents (altimetry)',
  },
  // Irish Marine Institute Northeast Atlantic Model — hourly, ~1.25km,
  // runs ~3 days ahead. Covers 48-58N, -18 to -1E.
  neatl: {
    id: 'IMI_NEATL',
    base: ERDDAP_MARINE_IE,
    variables: [
      'sea_surface_temperature',
      'sea_surface_height',
      'sea_surface_salinity',
      'sea_surface_x_velocity',
      'sea_surface_y_velocity',
      'mixed_layer_depth',
    ],
    coverage: { latMin: 48.05, latMax: 57.95, lonMin: -17.95, lonMax: -1.05 },
    queryStride: 8, // 0.0125 deg native — sample ~0.1 deg
    transport: 'fetch', // CORS enabled
    ttlMinutes: 240,
    title: 'NE Atlantic Model (Marine Institute)',
  },
};

export const EXTERNAL_APIS = {
  openMeteoMarine: 'https://marine-api.open-meteo.com/v1/marine',
  openMeteoWeather: 'https://api.open-meteo.com/v1/forecast',
};
