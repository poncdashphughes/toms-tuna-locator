// Tom's Tuna Locator v2 — Main entry point

import 'leaflet/dist/leaflet.css';
import './styles/main.css';
import './styles/sidebar.css';
import './styles/map.css';
import './styles/components.css';

import { initMap } from './map/init.js';
import { initializeLayers, toggleLayer, setLayerOpacity, recreateLayers } from './map/layers.js';
import { updateHotspotMarkers, toggleHotspotLayer, setLaunchMarker, clearLaunchMarker } from './map/markers.js';
import { calculateDistance, calculateBearing, bearingToCompass, estimateTravelTime, drawRoute, clearRoutes } from './map/routes.js';
import { initCoordinateDisplay } from './map/controls.js';
import { SPECIES_PREFS } from './config/species.js';
import { filterZones } from './config/zones.js';
import { PORTS } from './config/ports.js';
import { state, subscribe, emit, updateState } from './state.js';
import { fetchAllData } from './data/orchestrator.js';
import { scoreAllZones } from './scoring/engine.js';
import { planDays, renderPlanner } from './planner.js';
import L from 'leaflet';

// ============================================
// INITIALIZATION
// ============================================

const map = initMap();
initializeLayers(map);
initCoordinateDisplay(map);
populatePortDropdown();
populateSpeciesGrid();
populateLayerToggles();
initDataStatusPanel();
initEventHandlers(map);

// Show loading and fetch data
showLoading(true);
runDataFetchAndScore(map);

console.log('🐟 Tom\'s Tuna Locator v2 initialized');

// ============================================
// DATA FETCH + SCORE PIPELINE
// ============================================

async function runDataFetchAndScore(map) {
  const zones = filterZones(state.launchPoint, state.region);
  const speciesPrefs = SPECIES_PREFS[state.species];

  updateLoadingSteps([
    { key: 'sst', label: 'Sea Surface Temperature', status: 'active' },
    { key: 'chloro', label: 'Chlorophyll-a (gap-filled)', status: 'pending' },
    { key: 'ocean', label: 'Currents, Eddies & SSH', status: 'pending' },
    { key: 'weather', label: 'Wind & Waves (7-day)', status: 'pending' },
    { key: 'moon', label: 'Moon Phase', status: 'pending' },
  ]);

  const stepStatus = {};
  const allData = await fetchAllData(zones, state.date, (source, region, status) => {
    stepStatus[source] = status;
    updateLoadingStepStatus(source, status === 'done' ? 'done' : 'error');
  });

  // Score all zones with real data
  const scored = scoreAllZones(zones, allData, speciesPrefs, 0, state.date);
  updateState('scoredZones', scored);
  updateState('rawData', allData);

  // Update map
  updateHotspotMarkers(map, scored, (item, rank) => showInfoPanel(item, rank));

  // Update recommendations if launch point set
  if (state.launchPoint) {
    updateRecommendations(scored);
  }

  // Update conditions panel
  updateConditionsPanel(scored);
  updateWeatherPanel(scored);

  // Trip planner — only meaningful planning forward from today
  updatePlanner(zones, allData, speciesPrefs);

  showLoading(false);
}

// ============================================
// UI: TRIP PLANNER
// ============================================

function updatePlanner(zones, allData, speciesPrefs) {
  const section = document.getElementById('planner-section');
  const list = document.getElementById('planner-list');

  // A selected past date makes "days ahead" misleading — hide the planner
  const isPast = state.date && new Date(`${state.date}T12:00:00Z`) < new Date(new Date().toISOString().split('T')[0] + 'T00:00:00Z');
  if (isPast) {
    section.style.display = 'none';
    return;
  }

  const plan = planDays(zones, allData, speciesPrefs, state.launchPoint);
  if (plan.length === 0) {
    section.style.display = 'none';
    return;
  }

  section.style.display = 'block';
  renderPlanner(list, plan, (day) => {
    map.setView([day.bestZone.lat, day.bestZone.lng], 7);
    const item = state.scoredZones.find(s => s.zone.id === day.bestZone.id);
    if (item) showInfoPanel(item, state.scoredZones.indexOf(item));
  });
}

// ============================================
// UI: PORT DROPDOWN
// ============================================

function populatePortDropdown() {
  const select = document.getElementById('launch-preset');
  const groups = {};

  PORTS.forEach(port => {
    if (!groups[port.group]) groups[port.group] = [];
    groups[port.group].push(port);
  });

  Object.entries(groups).forEach(([group, ports]) => {
    const optgroup = document.createElement('optgroup');
    optgroup.label = group;
    ports.forEach(port => {
      const opt = document.createElement('option');
      opt.value = `${port.lat},${port.lng}`;
      opt.textContent = port.name;
      optgroup.appendChild(opt);
    });
    select.appendChild(optgroup);
  });
}

// ============================================
// UI: SPECIES GRID
// ============================================

function populateSpeciesGrid() {
  const grid = document.getElementById('species-grid');
  Object.entries(SPECIES_PREFS).forEach(([key, sp]) => {
    const btn = document.createElement('div');
    btn.className = `species-btn ${key === state.species ? 'active' : ''}`;
    btn.dataset.species = key;
    btn.innerHTML = `
      <span>${sp.emoji}</span>
      <strong>${sp.name}</strong>
      <small>${sp.sst.min}-${sp.sst.max}&deg;C optimal</small>
    `;
    btn.addEventListener('click', () => {
      grid.querySelectorAll('.species-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateState('species', key);
      showLoading(true);
      runDataFetchAndScore(map);
    });
    grid.appendChild(btn);
  });
}

// ============================================
// UI: LAYER TOGGLES
// ============================================

function populateLayerToggles() {
  const container = document.getElementById('layers-container');
  const layers = [
    { key: 'sst', icon: 'sst', name: 'Sea Surface Temperature', desc: 'NASA JPL MUR SST &bull; 1km resolution', emoji: '🌡️' },
    { key: 'chlorophyll', icon: 'chlorophyll', name: 'Chlorophyll-a', desc: 'NOAA DINEOF &bull; Gap-filled, cloud-free', emoji: '🌿' },
    { key: 'bathymetry', icon: 'bathymetry', name: 'Bathymetry', desc: 'EMODnet &bull; Seafloor topography', emoji: '🌊' },
    { key: 'hotspots', icon: 'hotspots', name: 'Predicted Hotspots', desc: 'Real-data scored fishing zones', emoji: '🎯' },
  ];

  layers.forEach(layer => {
    const active = state.layers[layer.key] ? 'active' : '';

    const toggleEl = document.createElement('div');
    toggleEl.className = `layer-toggle ${active}`;
    toggleEl.dataset.layer = layer.key;
    toggleEl.innerHTML = `
      <div class="layer-info">
        <div class="layer-icon ${layer.icon}">${layer.emoji}</div>
        <div>
          <div class="layer-name">${layer.name}</div>
          <div class="layer-desc">${layer.desc}</div>
        </div>
      </div>
      <div class="toggle-switch"></div>
    `;

    toggleEl.addEventListener('click', () => {
      toggleEl.classList.toggle('active');
      if (layer.key === 'hotspots') {
        state.layers.hotspots = !state.layers.hotspots;
        toggleHotspotLayer(map);
      } else {
        toggleLayer(map, layer.key);
      }
      // Show/hide opacity control
      const opCtrl = toggleEl.nextElementSibling;
      if (opCtrl?.classList.contains('opacity-control')) {
        opCtrl.style.display = state.layers[layer.key] ? 'block' : 'none';
      }
    });

    container.appendChild(toggleEl);

    // Opacity control (not for hotspots)
    if (layer.key !== 'hotspots') {
      const opacity = Math.round((state.opacities[layer.key] || 0.7) * 100);
      const opCtrl = document.createElement('div');
      opCtrl.className = 'opacity-control';
      opCtrl.dataset.layer = layer.key;
      opCtrl.style.display = state.layers[layer.key] ? 'block' : 'none';
      opCtrl.innerHTML = `
        <label>Opacity: <span class="opacity-value">${opacity}%</span></label>
        <input type="range" class="opacity-slider" min="0" max="100" value="${opacity}">
      `;
      opCtrl.querySelector('.opacity-slider').addEventListener('input', (e) => {
        const val = e.target.value / 100;
        setLayerOpacity(layer.key, val);
        opCtrl.querySelector('.opacity-value').textContent = `${e.target.value}%`;
      });
      container.appendChild(opCtrl);
    }
  });
}

// ============================================
// UI: DATA STATUS
// ============================================

function initDataStatusPanel() {
  const container = document.getElementById('data-status-container');
  const sources = [
    { key: 'sst', label: 'SST: NASA MUR / MI model' },
    { key: 'chlorophyll', label: 'Chlorophyll: NOAA DINEOF' },
    { key: 'oceanmodel', label: 'Eddies & currents: altimetry / MI model' },
    { key: 'weather', label: 'Weather: Open-Meteo' },
    { key: 'moon', label: 'Moon: computed locally' },
    { key: 'bathymetry', label: 'Bathymetry: EMODnet' },
  ];

  container.innerHTML = sources.map(s =>
    `<div class="status-row" id="status-${s.key}">
      <div class="status-dot loading"></div>
      <span>${s.label}</span>
    </div>`
  ).join('') + '<div class="data-status-notice" id="data-status-notice" style="display:none;"></div>';

  const notice = container.querySelector('#data-status-notice');

  // Bathymetry is always "live" (WMS only)
  const bathDot = container.querySelector('#status-bathymetry .status-dot');
  if (bathDot) { bathDot.className = 'status-dot live'; }

  // Listen for status updates
  subscribe('dataSourceStatus', ({ source, status }) => {
    const row = container.querySelector(`#status-${source}`);
    if (!row) return;
    const dot = row.querySelector('.status-dot');
    const cls = status === 'ready' ? 'live'
      : status === 'cached' ? 'cached'
      : status === 'error' ? 'error'
      : 'loading';
    dot.className = `status-dot ${cls}`;
    row.title = status === 'cached' ? 'Source temporarily unavailable — showing last cached data'
      : status === 'error' ? 'Source temporarily unavailable'
      : '';

    // Summarise any degraded sources in a single notice line
    const dots = [...container.querySelectorAll('.status-dot')];
    const errored = dots.filter(d => d.classList.contains('error')).length;
    const cached = dots.filter(d => d.classList.contains('cached')).length;
    if (errored || cached) {
      notice.style.display = 'block';
      notice.className = `data-status-notice ${errored ? 'error' : 'cached'}`;
      notice.textContent = cached && !errored
        ? '⚠ A data provider is having an outage — showing recent cached data. Scores still valid.'
        : '⚠ A data provider is temporarily down. Scoring on the sources still available.';
    } else {
      notice.style.display = 'none';
    }
  });
}

// ============================================
// UI: LOADING
// ============================================

function showLoading(show) {
  const el = document.getElementById('loading');
  el.classList.toggle('visible', show);
}

function updateLoadingSteps(steps) {
  const container = document.getElementById('loading-steps');
  container.innerHTML = steps.map(s =>
    `<div class="loading-step ${s.status}" id="loading-step-${s.key}">
      <span class="loading-step-icon">${s.status === 'done' ? '✓' : s.status === 'error' ? '✕' : s.status === 'active' ? '◌' : '·'}</span>
      <span>${s.label}</span>
    </div>`
  ).join('');
}

function updateLoadingStepStatus(key, status) {
  const el = document.getElementById(`loading-step-${key}`);
  if (!el) return;
  el.className = `loading-step ${status}`;
  const icon = el.querySelector('.loading-step-icon');
  if (icon) icon.textContent = status === 'done' ? '✓' : status === 'error' ? '✕' : '◌';
}

// ============================================
// UI: INFO PANEL
// ============================================

function showInfoPanel(item, rank) {
  const panel = document.getElementById('info-panel');
  const content = document.getElementById('info-panel-content');
  const speciesPrefs = SPECIES_PREFS[state.species];

  const data = item.rawData;
  const bd = item.breakdown;

  // Format temperature
  const formatTemp = (c) => {
    if (c === null || c === undefined) return 'N/A';
    return state.useFahrenheit ? `${(c * 9 / 5 + 32).toFixed(1)}\u00B0F` : `${c.toFixed(1)}\u00B0C`;
  };

  let html = `
    <div class="info-row"><span class="info-label">Location</span><span class="info-value">${item.zone.name}</span></div>
    <div class="info-row"><span class="info-label">Rank</span><span class="info-value">#${rank + 1}</span></div>
    <div class="info-row"><span class="info-label">Score</span><span class="info-value ${item.score > 0.7 ? 'excellent' : item.score > 0.5 ? 'good' : 'moderate'}">${Math.round(item.score * 100)}%</span></div>
    <div class="info-row"><span class="info-label">Data Coverage</span><span class="info-value">${Math.round(item.dataCompleteness * 100)}%</span></div>
    <div class="info-row"><span class="info-label">SST</span><span class="info-value">${formatTemp(data.sst)}</span></div>
    <div class="info-row"><span class="info-label">Chlorophyll</span><span class="info-value">${data.chlorophyll != null ? data.chlorophyll.toFixed(2) + ' mg/m³' : 'N/A'}</span></div>
    <div class="info-row"><span class="info-label">Current Speed</span><span class="info-value">${data.currentSpeed != null ? data.currentSpeed.toFixed(2) + ' m/s' : 'N/A'}</span></div>
    <div class="info-row"><span class="info-label">Salinity</span><span class="info-value">${data.salinity != null ? data.salinity.toFixed(1) + ' PSU' : 'N/A'}</span></div>
    <div class="info-row"><span class="info-label">SSH Anomaly</span><span class="info-value">${data.sshAnomaly != null ? (data.sshAnomaly >= 0 ? '+' : '') + (data.sshAnomaly * 100).toFixed(0) + ' cm' : 'N/A'}</span></div>
    <div class="info-row"><span class="info-label">Mixed Layer</span><span class="info-value">${data.mld != null ? data.mld.toFixed(0) + ' m' : 'N/A'}</span></div>
    <div class="info-row"><span class="info-label">SST Front</span><span class="info-value">${data.sstGradient != null ? (data.sstGradient > 0.05 ? 'Yes (' + data.sstGradient.toFixed(3) + ' C/km)' : 'Weak') : 'N/A'}</span></div>
    <div class="info-row"><span class="info-label">Depth Zone</span><span class="info-value">${item.zone.depth}</span></div>
    <div class="info-row"><span class="info-label">Structure</span><span class="info-value" style="text-transform: capitalize;">${item.zone.structureType}</span></div>
  `;

  // Weather info
  if (data.weather) {
    const w = data.weather;
    if (w.windSpeedKnots != null) {
      html += `<div class="info-row"><span class="info-label">Wind</span><span class="info-value">${w.windSpeedKnots.toFixed(0)} kt</span></div>`;
    }
    if (w.waveHeight != null) {
      html += `<div class="info-row"><span class="info-label">Waves</span><span class="info-value">${w.waveHeight.toFixed(1)} m</span></div>`;
    }
  }

  // Distance from launch
  if (state.launchPoint) {
    const dist = calculateDistance(state.launchPoint.lat, state.launchPoint.lng, item.zone.lat, item.zone.lng);
    const bearing = calculateBearing(state.launchPoint.lat, state.launchPoint.lng, item.zone.lat, item.zone.lng);
    const travel = estimateTravelTime(dist);
    html += `
      <div class="info-row"><span class="info-label">Distance</span><span class="info-value">${dist.toFixed(0)} nm</span></div>
      <div class="info-row"><span class="info-label">Bearing</span><span class="info-value">${Math.round(bearing)}\u00B0 (${bearingToCompass(bearing)})</span></div>
      <div class="info-row"><span class="info-label">Travel Time</span><span class="info-value">${travel} @ 20kts</span></div>
    `;

    drawRoute(map, state.launchPoint.lat, state.launchPoint.lng, item.zone.lat, item.zone.lng, dist, travel);
  }

  // Factor breakdown bars
  html += '<div class="factor-breakdown" style="margin-top: 16px;"><div class="section-title">Factor Breakdown</div>';
  const factorMeta = {
    sstMatch:          { icon: '🌡️', label: 'SST Match' },
    sstFrontProximity: { icon: '🔥', label: 'SST Front' },
    chlorophyllMatch:  { icon: '🌿', label: 'Chlorophyll' },
    sshAnomaly:        { icon: '🌀', label: 'SSH/Eddies' },
    currentSpeed:      { icon: '🌊', label: 'Currents' },
    salinity:          { icon: '💧', label: 'Salinity' },
    structureBonus:    { icon: '🏔️', label: 'Structure' },
    mixedLayerDepth:   { icon: '📏', label: 'Mixed Layer' },
    windConditions:    { icon: '💨', label: 'Wind' },
    pressureTrend:     { icon: '📊', label: 'Pressure' },
    waveHeight:        { icon: '🌊', label: 'Waves' },
    moonPhase:         { icon: '🌙', label: 'Moon' },
    seasonalPhase:     { icon: '📅', label: 'Season' },
  };

  for (const [key, meta] of Object.entries(factorMeta)) {
    const f = bd[key];
    if (!f) continue;
    const pct = Math.round(f.score * 100);
    const color = f.confidence === 0 ? '#475569' : pct > 70 ? '#10b981' : pct > 40 ? '#f59e0b' : '#ef4444';
    const opacity = f.confidence === 0 ? 0.3 : 1;

    html += `
      <div class="factor-bar-row" style="opacity: ${opacity};">
        <span class="factor-bar-icon">${meta.icon}</span>
        <span class="factor-bar-label">${meta.label}</span>
        <div class="factor-bar-track">
          <div class="factor-bar-fill" style="width: ${pct}%; background: ${color};"></div>
        </div>
        <span class="factor-bar-value">${f.confidence === 0 ? '--' : pct + '%'}</span>
      </div>
    `;
  }
  html += '</div>';

  content.innerHTML = html;
  panel.classList.add('visible');
}

// ============================================
// UI: RECOMMENDATIONS
// ============================================

function updateRecommendations(scored) {
  if (!state.launchPoint) return;

  const section = document.getElementById('recommendations-section');
  const list = document.getElementById('recommendations-list');
  section.style.display = 'block';

  const ranked = scored.map(item => {
    const dist = calculateDistance(state.launchPoint.lat, state.launchPoint.lng, item.zone.lat, item.zone.lng);
    const bearing = calculateBearing(state.launchPoint.lat, state.launchPoint.lng, item.zone.lat, item.zone.lng);
    const distScore = Math.max(0, 1 - dist / 150);
    const combined = item.score * 0.6 + distScore * 0.4;

    return { ...item, distance: dist, bearing, compassDir: bearingToCompass(bearing), travelTime: estimateTravelTime(dist), combinedScore: combined };
  }).sort((a, b) => b.combinedScore - a.combinedScore);

  const formatTemp = (c) => {
    if (c === null || c === undefined) return 'N/A';
    return state.useFahrenheit ? `${(c * 9 / 5 + 32).toFixed(1)}\u00B0F` : `${c.toFixed(1)}\u00B0C`;
  };

  list.innerHTML = ranked.slice(0, 4).map((item, i) => {
    const badgeClass = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
    const cardClass = i === 0 ? 'best' : '';
    const sst = item.rawData?.sst;

    return `
      <div class="recommendation-card ${cardClass}" data-lat="${item.zone.lat}" data-lng="${item.zone.lng}" data-id="${item.zone.id}">
        <div class="rec-header">
          <div class="rec-rank">
            <div class="rec-badge ${badgeClass}">${i + 1}</div>
            <span class="rec-name">${item.zone.name}</span>
          </div>
          <span class="rec-score">${Math.round(item.combinedScore * 100)}%</span>
        </div>
        <div class="rec-details">
          <div class="rec-detail"><span class="rec-detail-icon">📍</span><strong>${item.distance.toFixed(0)}nm</strong> ${item.compassDir}</div>
          <div class="rec-detail"><span class="rec-detail-icon">⏱️</span><strong>${item.travelTime}</strong></div>
          <div class="rec-detail"><span class="rec-detail-icon">🌡️</span><strong>${formatTemp(sst)}</strong></div>
        </div>
      </div>
    `;
  }).join('');

  // Click handlers for recommendation cards
  list.querySelectorAll('.recommendation-card').forEach(card => {
    card.addEventListener('click', () => {
      const lat = parseFloat(card.dataset.lat);
      const lng = parseFloat(card.dataset.lng);
      const id = card.dataset.id;
      map.setView([lat, lng], 8);
      const item = scored.find(s => s.zone.id === id);
      if (item) {
        const rank = scored.indexOf(item);
        showInfoPanel(item, rank);
      }
    });
  });

  // Draw route to best
  if (ranked.length > 0) {
    const best = ranked[0];
    drawRoute(map, state.launchPoint.lat, state.launchPoint.lng, best.zone.lat, best.zone.lng, best.distance, best.travelTime);
  }
}

// ============================================
// UI: CONDITIONS & WEATHER PANELS
// ============================================

function updateConditionsPanel(scored) {
  const section = document.getElementById('conditions-section');
  const container = document.getElementById('conditions-container');
  if (!scored || scored.length === 0) return;

  const top = scored[0];
  const data = top.rawData;
  if (!data.sst && !data.chlorophyll) return;

  section.style.display = 'block';

  const formatTemp = (c) => {
    if (c === null) return 'N/A';
    return state.useFahrenheit ? `${(c * 9 / 5 + 32).toFixed(1)}\u00B0F` : `${c.toFixed(1)}\u00B0C`;
  };

  container.innerHTML = `
    <div class="conditions-grid">
      <div class="condition-card">
        <div class="condition-icon">🌡️</div>
        <div class="condition-value">${formatTemp(data.sst)}</div>
        <div class="condition-label">SST at #1 zone</div>
      </div>
      <div class="condition-card">
        <div class="condition-icon">🌿</div>
        <div class="condition-value">${data.chlorophyll != null ? data.chlorophyll.toFixed(2) : 'N/A'}</div>
        <div class="condition-label">Chlorophyll mg/m³</div>
      </div>
      <div class="condition-card">
        <div class="condition-icon">🌊</div>
        <div class="condition-value">${data.currentSpeed != null ? data.currentSpeed.toFixed(2) : 'N/A'}</div>
        <div class="condition-label">Current m/s</div>
      </div>
      <div class="condition-card">
        <div class="condition-icon">💧</div>
        <div class="condition-value">${data.salinity != null ? data.salinity.toFixed(1) : 'N/A'}</div>
        <div class="condition-label">Salinity PSU</div>
      </div>
    </div>
  `;
}

function updateWeatherPanel(scored) {
  const section = document.getElementById('weather-section');
  const container = document.getElementById('weather-container');
  if (!scored || scored.length === 0) return;

  const top = scored[0];
  const w = top.rawData?.weather;
  const moon = top.rawData?.moon;
  if (!w && !moon) return;

  section.style.display = 'block';

  container.innerHTML = `
    <div class="conditions-grid">
      <div class="condition-card">
        <div class="condition-icon">💨</div>
        <div class="condition-value">${w?.windSpeedKnots != null ? w.windSpeedKnots.toFixed(0) + ' kt' : 'N/A'}</div>
        <div class="condition-label">Wind Speed</div>
      </div>
      <div class="condition-card">
        <div class="condition-icon">🌊</div>
        <div class="condition-value">${w?.waveHeight != null ? w.waveHeight.toFixed(1) + ' m' : 'N/A'}</div>
        <div class="condition-label">Wave Height</div>
      </div>
      <div class="condition-card">
        <div class="condition-icon">📊</div>
        <div class="condition-value">${w?.pressure != null ? Math.round(w.pressure) + ' hPa' : 'N/A'}</div>
        <div class="condition-label">Pressure</div>
      </div>
      <div class="condition-card">
        <div class="condition-icon">🌙</div>
        <div class="condition-value">${moon?.phaseName || 'N/A'}</div>
        <div class="condition-label">${moon?.illumination != null ? moon.illumination + '% illuminated' : 'Moon Phase'}</div>
      </div>
    </div>
  `;
}

// ============================================
// EVENT HANDLERS
// ============================================

function initEventHandlers(map) {
  // Sidebar toggle
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');

  sidebarToggle.addEventListener('click', () => {
    sidebar.classList.toggle('collapsed');
    sidebarToggle.classList.toggle('is-collapsed', sidebar.classList.contains('collapsed'));
    if (window.innerWidth <= 768) {
      overlay.classList.toggle('visible', !sidebar.classList.contains('collapsed'));
    }
    setTimeout(() => map.invalidateSize(), 300);
  });

  overlay.addEventListener('click', () => {
    sidebar.classList.add('collapsed');
    sidebarToggle.classList.add('is-collapsed');
    overlay.classList.remove('visible');
    setTimeout(() => map.invalidateSize(), 300);
  });

  // Auto-collapse on mobile
  if (window.innerWidth <= 768) sidebar.classList.add('collapsed');
  window.addEventListener('resize', () => {
    if (window.innerWidth > 768) overlay.classList.remove('visible');
    map.invalidateSize();
  });

  // Launch point — preset dropdown
  document.getElementById('launch-preset').addEventListener('change', (e) => {
    if (e.target.value) {
      const [lat, lng] = e.target.value.split(',').map(Number);
      const name = e.target.options[e.target.selectedIndex].text;
      setLaunchPoint(lat, lng, name);
    }
  });

  // Launch point — custom coords
  document.getElementById('set-launch-btn').addEventListener('click', () => {
    const lat = parseFloat(document.getElementById('launch-lat').value);
    const lng = parseFloat(document.getElementById('launch-lng').value);
    if (!isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      setLaunchPoint(lat, lng, `${lat.toFixed(2)}\u00B0, ${lng.toFixed(2)}\u00B0`);
      document.getElementById('launch-preset').value = '';
    }
  });

  // Clear launch
  document.getElementById('clear-launch-btn').addEventListener('click', clearLaunchPointUI);

  // Temperature unit toggle
  document.getElementById('temp-unit-switch').addEventListener('change', (e) => {
    state.useFahrenheit = e.target.checked;
    document.querySelectorAll('.unit-label').forEach(l => {
      l.classList.toggle('active', (l.dataset.unit === 'F') === state.useFahrenheit);
    });
    updateGradientLabels();
    updateSpeciesLabels();
    // Re-render panels
    if (state.scoredZones.length > 0) {
      updateConditionsPanel(state.scoredZones);
      updateWeatherPanel(state.scoredZones);
      if (state.launchPoint) updateRecommendations(state.scoredZones);
    }
  });

  // Region selector (used when no launch point is set)
  const REGION_VIEWS = {
    'us-ne': { center: [40.3, -70.8], zoom: 6 },
    'us-se': { center: [31.0, -78.0], zoom: 6 },
    'eu':    { center: [52.8, -11.0], zoom: 6 },
  };
  document.getElementById('region-select').addEventListener('change', (e) => {
    updateState('region', e.target.value);
    const view = REGION_VIEWS[e.target.value] || REGION_VIEWS['us-ne'];
    map.setView(view.center, view.zoom);
    showLoading(true);
    runDataFetchAndScore(map);
  });

  // Date picker — blank means "latest"; the Irish ocean model allows up to
  // 2 days ahead, so cap the picker there
  const dateInput = document.getElementById('data-date');
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + 2);
  dateInput.max = maxDate.toISOString().split('T')[0];

  document.getElementById('apply-date-btn').addEventListener('click', () => {
    state.date = dateInput.value || null;
    recreateLayers(map);
    showLoading(true);
    runDataFetchAndScore(map);
  });

  // Close info panel
  document.getElementById('close-info-btn').addEventListener('click', () => {
    document.getElementById('info-panel').classList.remove('visible');
    clearRoutes(map);
  });

  // Close panel on map click
  map.on('click', () => {
    document.getElementById('info-panel').classList.remove('visible');
  });
}

// ============================================
// LAUNCH POINT
// ============================================

function setLaunchPoint(lat, lng, name) {
  updateState('launchPoint', { lat, lng, name });

  document.getElementById('launch-info').style.display = 'block';
  document.getElementById('launch-name').textContent = name;

  setLaunchMarker(map, lat, lng, name);

  // Re-fetch and score for the correct region
  showLoading(true);
  runDataFetchAndScore(map).then(() => {
    // Fit map to launch + top hotspots
    const scored = state.scoredZones;
    if (scored.length > 0) {
      const bounds = L.latLngBounds([[lat, lng]]);
      scored.slice(0, 3).forEach(s => bounds.extend([s.zone.lat, s.zone.lng]));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 7 });
    } else {
      map.setView([lat, lng], 6);
    }
  });
}

function clearLaunchPointUI() {
  updateState('launchPoint', null);
  clearLaunchMarker(map);
  clearRoutes(map);
  document.getElementById('launch-info').style.display = 'none';
  document.getElementById('recommendations-section').style.display = 'none';
  document.getElementById('launch-preset').value = '';
  document.getElementById('launch-lat').value = '';
  document.getElementById('launch-lng').value = '';
  showLoading(true);
  runDataFetchAndScore(map);
}

// ============================================
// HELPERS
// ============================================

function updateGradientLabels() {
  const el = document.getElementById('gradient-labels');
  if (!el) return;
  if (state.useFahrenheit) {
    el.innerHTML = '<span>46&deg;F</span><span>57&deg;F</span><span>68&deg;F</span><span>79&deg;F</span>';
  } else {
    el.innerHTML = '<span>8&deg;C</span><span>14&deg;C</span><span>20&deg;C</span><span>26&deg;C</span>';
  }
}

function updateSpeciesLabels() {
  document.querySelectorAll('.species-btn').forEach(btn => {
    const key = btn.dataset.species;
    const sp = SPECIES_PREFS[key];
    if (!sp) return;
    const small = btn.querySelector('small');
    if (small) {
      if (state.useFahrenheit) {
        small.textContent = `${Math.round(sp.sst.min * 9 / 5 + 32)}-${Math.round(sp.sst.max * 9 / 5 + 32)}\u00B0F optimal`;
      } else {
        small.textContent = `${sp.sst.min}-${sp.sst.max}\u00B0C optimal`;
      }
    }
  });
}
