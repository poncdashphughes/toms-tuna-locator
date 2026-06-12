// Map controls — coordinate display

export function initCoordinateDisplay(map) {
  const el = document.getElementById('coords');
  if (!el) return;

  map.on('mousemove', (e) => {
    const { lat, lng } = e.latlng;
    const latDir = lat >= 0 ? 'N' : 'S';
    const lngDir = lng >= 0 ? 'E' : 'W';
    el.textContent = `${Math.abs(lat).toFixed(4)}\u00B0${latDir}, ${Math.abs(lng).toFixed(4)}\u00B0${lngDir}`;
  });
}
