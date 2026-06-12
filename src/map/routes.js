// Route drawing, distance calculation, bearing

import L from 'leaflet';

let routeLines = [];

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const EARTH_RADIUS_NM = 3440.065;

export function calculateDistance(lat1, lng1, lat2, lng2) {
  const dLat = (lat2 - lat1) * DEG_TO_RAD;
  const dLng = (lng2 - lng1) * DEG_TO_RAD;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * DEG_TO_RAD) * Math.cos(lat2 * DEG_TO_RAD) *
    Math.sin(dLng / 2) ** 2;
  return EARTH_RADIUS_NM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calculateBearing(lat1, lng1, lat2, lng2) {
  const dLng = (lng2 - lng1) * DEG_TO_RAD;
  const y = Math.sin(dLng) * Math.cos(lat2 * DEG_TO_RAD);
  const x = Math.cos(lat1 * DEG_TO_RAD) * Math.sin(lat2 * DEG_TO_RAD) -
    Math.sin(lat1 * DEG_TO_RAD) * Math.cos(lat2 * DEG_TO_RAD) * Math.cos(dLng);
  return (Math.atan2(y, x) * RAD_TO_DEG + 360) % 360;
}

export function bearingToCompass(bearing) {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
    'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(bearing / 22.5) % 16];
}

export function estimateTravelTime(distanceNm, speedKnots = 20) {
  const totalMinutes = Math.round((distanceNm / speedKnots) * 60);
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function drawRoute(map, fromLat, fromLng, toLat, toLng, distance, travelTime) {
  clearRoutes(map);

  const line = L.polyline(
    [[fromLat, fromLng], [toLat, toLng]],
    { color: '#f59e0b', weight: 3, opacity: 0.8, dashArray: '10, 10', className: 'route-line' }
  ).addTo(map);
  routeLines.push(line);

  // Distance label at midpoint
  const midLat = (fromLat + toLat) / 2;
  const midLng = (fromLng + toLng) / 2;
  const label = L.marker([midLat, midLng], {
    icon: L.divIcon({
      className: 'route-label',
      html: `<div style="
        background: rgba(15,31,61,0.9);
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 11px;
        color: #f59e0b;
        font-weight: 600;
        white-space: nowrap;
        border: 1px solid rgba(245,158,11,0.3);
      ">${Math.round(distance)}nm &bull; ${travelTime}</div>`,
      iconSize: [80, 20],
      iconAnchor: [40, 10],
    }),
  }).addTo(map);
  routeLines.push(label);
}

export function clearRoutes(map) {
  routeLines.forEach(l => map.removeLayer(l));
  routeLines = [];
}
