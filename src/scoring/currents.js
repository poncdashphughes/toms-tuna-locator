// Ocean current, salinity, and mixed layer depth scoring

export function scoreCurrentSpeed(speed) {
  if (speed === null || speed === undefined || isNaN(speed)) {
    return { score: 0, confidence: 0, value: null };
  }

  // >0.15 m/s correlates with higher catch rates
  // Optimal around 0.15-0.8 m/s
  // Too fast (>1.0) makes fishing difficult
  let score;
  if (speed < 0.05) score = 0.2;
  else if (speed < 0.15) score = 0.5;
  else if (speed <= 0.8) score = 1.0;
  else score = Math.max(0, 1 - (speed - 0.8) / 0.5);

  return { score, confidence: 1, value: speed };
}

export function scoreSalinity(salinity, speciesPrefs) {
  if (salinity === null || salinity === undefined || isNaN(salinity)) {
    return { score: 0, confidence: 0, value: null };
  }

  const { min, max } = speciesPrefs.salinity;

  if (salinity >= min && salinity <= max) {
    return { score: 1.0, confidence: 1, value: salinity };
  }

  const dist = salinity < min ? min - salinity : salinity - max;
  const score = Math.max(0, 1 - dist / 2);

  return { score, confidence: 1, value: salinity };
}

// SSH anomaly (m) relative to the regional mean — mesoscale highs/lows mark
// eddies whose edges concentrate bait. Moderate anomalies score best;
// dead-flat water and strong eddy cores score lower.
export function scoreSSHAnomaly(anomalyM) {
  if (anomalyM === null || anomalyM === undefined || isNaN(anomalyM)) {
    return { score: 0, confidence: 0, value: null };
  }

  const mag = Math.abs(anomalyM);
  let score;
  if (mag < 0.02) score = 0.4;
  else if (mag < 0.05) score = 0.4 + (mag - 0.02) / 0.03 * 0.4; // ramp to 0.8
  else if (mag <= 0.20) score = 1.0;
  else if (mag <= 0.35) score = 0.7;
  else score = 0.5;

  return { score, confidence: 1, value: anomalyM };
}

export function scoreMixedLayerDepth(mld) {
  if (mld === null || mld === undefined || isNaN(mld)) {
    return { score: 0, confidence: 0, value: null };
  }

  // Shallow MLD (20-80m) concentrates food chain = better
  let score;
  if (mld >= 20 && mld <= 80) score = 1.0;
  else if (mld < 20) score = 0.6;
  else score = Math.max(0, 1 - (mld - 80) / 120);

  return { score, confidence: 1, value: mld };
}
