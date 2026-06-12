// Leaflet map initialization

import L from 'leaflet';

let map = null;

export function initMap() {
  map = L.map('map', {
    // Open on Tom's waters: southern New England, CT to the canyons
    center: [40.3, -70.8],
    zoom: 6,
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
