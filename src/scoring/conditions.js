// Weather, wave, moon, and seasonal scoring

export function scoreWind(windSpeedKnots) {
  if (windSpeedKnots === null || windSpeedKnots === undefined || isNaN(windSpeedKnots)) {
    return { score: 0, confidence: 0, value: null };
  }

  // 10-20 knots optimal for tuna fishing
  let score;
  if (windSpeedKnots >= 10 && windSpeedKnots <= 20) score = 1.0;
  else if (windSpeedKnots < 5) score = 0.5;   // too calm
  else if (windSpeedKnots < 10) score = 0.7;
  else if (windSpeedKnots <= 25) score = 0.5;
  else score = Math.max(0, 1 - (windSpeedKnots - 25) / 15); // dangerous

  return { score, confidence: 1, value: windSpeedKnots };
}

export function scorePressureTrend(pressureChangeHpa3h) {
  if (pressureChangeHpa3h === null || pressureChangeHpa3h === undefined || isNaN(pressureChangeHpa3h)) {
    return { score: 0, confidence: 0, value: null };
  }

  // Stable or slowly rising = best
  // Rapidly dropping = storm approaching, poor fishing
  let score;
  if (pressureChangeHpa3h >= 0 && pressureChangeHpa3h <= 2) score = 1.0;
  else if (pressureChangeHpa3h < -3) score = 0.2;  // dropping fast
  else if (pressureChangeHpa3h < 0) score = 0.6;
  else score = 0.8; // rising fast is okay

  return { score, confidence: 1, value: pressureChangeHpa3h };
}

export function scoreWaveHeight(waveHeightM) {
  if (waveHeightM === null || waveHeightM === undefined || isNaN(waveHeightM)) {
    return { score: 0, confidence: 0, value: null };
  }

  // < 1.5m ideal, 1.5-2.5m okay, > 3.5m dangerous
  let score;
  if (waveHeightM <= 1.5) score = 1.0;
  else if (waveHeightM <= 2.5) score = 0.7;
  else if (waveHeightM <= 3.5) score = 0.3;
  else score = 0; // unsafe

  return { score, confidence: 1, value: waveHeightM };
}

export function scoreMoonPhase(illuminationPct) {
  if (illuminationPct === null || illuminationPct === undefined || isNaN(illuminationPct)) {
    return { score: 0, confidence: 0, value: null };
  }

  // New moon (0%) and full moon (100%) traditionally best (stronger tides)
  // Half moon (50%) = weakest tides
  const distFrom50 = Math.abs(illuminationPct - 50) / 50;
  const score = 0.5 + 0.5 * distFrom50;

  return { score, confidence: 1, value: illuminationPct };
}

export function scoreSeasonalPhase(month, speciesPrefs) {
  if (!month || !speciesPrefs.seasonalPeak) {
    return { score: 0.5, confidence: 1, value: month };
  }

  const peak = speciesPrefs.seasonalPeak;
  if (peak.includes(month)) return { score: 1.0, confidence: 1, value: month };

  // Adjacent months get partial score
  const isAdjacent = peak.some(m => {
    const diff = Math.abs(m - month);
    return diff === 1 || diff === 11;
  });

  return { score: isAdjacent ? 0.5 : 0.15, confidence: 1, value: month };
}
