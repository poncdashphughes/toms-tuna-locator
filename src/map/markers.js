// Hotspot and launch point markers

import L from 'leaflet';
import { state } from '@/state.js';

let hotspotLayer = null;
let launchMarker = null;
let rangeCircles = [];

export function updateHotspotMarkers(map, scoredZones, onHotspotClick) {
  if (hotspotLayer) {
    map.removeLayer(hotspotLayer);
  }

  hotspotLayer = L.layerGroup();
  const top10 = scoredZones.slice(0, 10);

  top10.forEach((item, index) => {
    const { zone, score, dataCompleteness } = item;
    const size = 20 + score * 35;
    const color = score > 0.7 ? '#10b981' : score > 0.5 ? '#f59e0b' : '#64748b';

    // Outer glow
    L.circleMarker([zone.lat, zone.lng], {
      radius: size * 1.3,
      fillColor: color,
      fillOpacity: 0.15,
      stroke: false,
    }).addTo(hotspotLayer);

    // Main circle
    const marker = L.circleMarker([zone.lat, zone.lng], {
      radius: size / 2,
      fillColor: color,
      fillOpacity: 0.6,
      color: '#ffffff',
      weight: dataCompleteness < 0.5 ? 1 : 2,
      opacity: 0.8,
      dashArray: dataCompleteness < 0.5 ? '4,4' : null,
    });

    // Rank label
    const label = L.divIcon({
      className: 'hotspot-marker',
      html: `<div style="
        width: 24px; height: 24px;
        background: ${color};
        border: 2px solid white;
        border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        font-size: 11px; font-weight: bold; color: white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      ">${index + 1}</div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });

    const labelMarker = L.marker([zone.lat, zone.lng], { icon: label });

    marker.on('click', () => onHotspotClick(item, index));
    labelMarker.on('click', () => onHotspotClick(item, index));

    marker.bindTooltip(`#${index + 1} ${zone.name}`, {
      direction: 'top',
      offset: [0, -size / 2],
    });

    marker.addTo(hotspotLayer);
    labelMarker.addTo(hotspotLayer);
  });

  if (state.layers.hotspots) {
    hotspotLayer.addTo(map);
  }
}

export function toggleHotspotLayer(map) {
  if (!hotspotLayer) return;
  if (state.layers.hotspots) {
    hotspotLayer.addTo(map);
  } else {
    map.removeLayer(hotspotLayer);
  }
}

export function setLaunchMarker(map, lat, lng, name) {
  clearLaunchMarker(map);

  const icon = L.divIcon({
    className: 'launch-marker',
    html: '<div class="launch-marker-inner">⚓</div>',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });

  launchMarker = L.marker([lat, lng], { icon })
    .addTo(map)
    .bindTooltip(`Launch: ${name}`, { direction: 'top', offset: [0, -16] });

  // Range circles (50nm, 100nm)
  [50, 100].forEach(range => {
    const circle = L.circle([lat, lng], {
      radius: range * 1852,
      color: 'rgba(245, 158, 11, 0.4)',
      fillColor: 'rgba(245, 158, 11, 0.05)',
      fillOpacity: 1,
      weight: 1,
      dashArray: '5, 5',
    }).addTo(map);
    circle.bindTooltip(`${range}nm range`, { sticky: true });
    rangeCircles.push(circle);
  });
}

export function clearLaunchMarker(map) {
  if (launchMarker) {
    map.removeLayer(launchMarker);
    launchMarker = null;
  }
  rangeCircles.forEach(c => map.removeLayer(c));
  rangeCircles = [];
}

export function getHotspotLayer() {
  return hotspotLayer;
}
