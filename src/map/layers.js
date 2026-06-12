// WMS layer management

import L from 'leaflet';
import { DATASETS } from '@/config/datasources.js';
import { state } from '@/state.js';

const wmsLayers = {};

export function createWMSLayer(sourceKey) {
  const ds = DATASETS[sourceKey];
  if (!ds || ds.wmsOnly === undefined && !ds.wmsBaseUrl && !ds.wmsLayer) {
    // For datasets with explicit WMS config
    if (!ds?.wmsBaseUrl) return null;
  }

  const params = {
    layers: ds.wmsLayer,
    format: 'image/png',
    transparent: true,
    version: '1.3.0',
    crs: L.CRS.EPSG4326,
  };

  // Add time parameter if date selected
  if (state.date && sourceKey !== 'bathymetry') {
    params.time = state.date + 'T12:00:00Z';
  }

  return L.tileLayer.wms(ds.wmsBaseUrl, params);
}

export function initializeLayers(map) {
  ['sst', 'chlorophyll', 'bathymetry'].forEach(key => {
    wmsLayers[key] = createWMSLayer(key);
    if (wmsLayers[key]) {
      wmsLayers[key].setOpacity(state.opacities[key] || 0.7);
      if (state.layers[key]) {
        wmsLayers[key].addTo(map);
      }
    }
  });
}

export function toggleLayer(map, layerKey) {
  state.layers[layerKey] = !state.layers[layerKey];

  if (layerKey === 'hotspots') return; // Handled separately

  if (wmsLayers[layerKey]) {
    if (state.layers[layerKey]) {
      wmsLayers[layerKey].addTo(map);
    } else {
      map.removeLayer(wmsLayers[layerKey]);
    }
  }
}

export function setLayerOpacity(layerKey, opacity) {
  state.opacities[layerKey] = opacity;
  if (wmsLayers[layerKey]) {
    wmsLayers[layerKey].setOpacity(opacity);
  }
}

export function recreateLayers(map) {
  // Remove existing layers
  Object.keys(wmsLayers).forEach(key => {
    if (wmsLayers[key] && state.layers[key]) {
      map.removeLayer(wmsLayers[key]);
    }
  });
  // Recreate with new date
  initializeLayers(map);
}

export function getWMSLayers() {
  return wmsLayers;
}
