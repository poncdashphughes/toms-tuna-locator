// Leaflet map initialization

import L from 'leaflet';

let map = null;

export function initMap() {
  map = L.map('map', {
    center: [40.0, -40.0],
    zoom: 4,
    minZoom: 3,
    maxZoom: 10,
  });

  // Dark ocean basemap
  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy;OpenStreetMap, &copy;CartoDB | Data: NOAA/NASA',
    subdomains: 'abcd',
    maxZoom: 19,
  }).addTo(map);

  return map;
}

export function getMap() {
  return map;
}
