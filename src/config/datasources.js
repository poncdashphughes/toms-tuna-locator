// API endpoints and dataset configurations for all data sources

export const ERDDAP_BASE = 'https://coastwatch.pfeg.noaa.gov/erddap';
export const ERDDAP_NCEI = 'https://www.ncei.noaa.gov/erddap';

export const DATASETS = {
  sst: {
    id: 'jplMURSST41',
    variable: 'analysed_sst',
    wmsBaseUrl: `${ERDDAP_BASE}/wms/jplMURSST41/request`,
    wmsLayer: 'jplMURSST41:analysed_sst',
    gridResolution: 0.01,
    queryStride: 10, // Sample every 10th point for speed (~0.1 deg)
    ttlMinutes: 360,
    title: 'Sea Surface Temperature',
  },
  chlorophyll: {
    id: 'nesdisVHNSQchlaDaily',
    variable: 'chlor_a',
    wmsBaseUrl: `${ERDDAP_BASE}/wms/nesdisVHNSQchlaDaily/request`,
    wmsLayer: 'nesdisVHNSQchlaDaily:chlor_a',
    queryStride: 5,
    ttlMinutes: 360,
    title: 'Chlorophyll-a',
  },
  bathymetry: {
    wmsOnly: true,
    wmsBaseUrl: `${ERDDAP_BASE}/wms/usgsCeSrtm30v1/request`,
    wmsLayer: 'usgsCeSrtm30v1:topo',
    title: 'Bathymetry',
  },
  hycom: {
    id: 'HYCOM_reg1_latest3d',
    base: ERDDAP_NCEI,
    variables: {
      water_temp: 'water_temp',
      salinity: 'salinity',
      water_u: 'water_u',
      water_v: 'water_v',
    },
    ttlMinutes: 360,
    title: 'Ocean Currents & Salinity',
  },
};

export const EXTERNAL_APIS = {
  openMeteoMarine: 'https://marine-api.open-meteo.com/v1/marine',
  openMeteoWeather: 'https://api.open-meteo.com/v1/forecast',
  noaaTides: 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter',
  usnoMoon: 'https://aa.usno.navy.mil/api/moon/phases/date',
  cmemsWms: 'https://nrt.cmems-du.eu/thredds/wms/dataset-duacs-nrt-global-merged-allsat-phy-l4',
};
