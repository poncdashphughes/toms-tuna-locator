// SST scoring — temperature match + front detection

// Score SST match using Gaussian decay from species optimal
export function scoreSSTMatch(actualSST, speciesPrefs) {
  if (actualSST === null || actualSST === undefined || isNaN(actualSST)) {
    return { score: 0, confidence: 0, value: null };
  }

  const { min, max, optimal } = speciesPrefs.sst;

  // Well outside range = 0
  if (actualSST < min - 3 || actualSST > max + 3) {
    return { score: 0, confidence: 1, value: actualSST };
  }

  // Gaussian falloff from optimal
  const sigma = (max - min) / 3;
  const score = Math.exp(-0.5 * ((actualSST - optimal) / sigma) ** 2);

  return { score, confidence: 1, value: actualSST };
}

// Score SST front proximity using gradient magnitude
export function scoreSSTFront(gradientMagnitude) {
  if (gradientMagnitude === null || gradientMagnitude === undefined || isNaN(gradientMagnitude)) {
    return { score: 0, confidence: 0, value: null };
  }

  // Gradient thresholds (C/km):
  // > 0.05 = front present
  // > 0.15 = strong front
  // > 0.30 = very strong front (max score)
  const score = Math.min(1, gradientMagnitude / 0.15);

  return { score, confidence: 1, value: gradientMagnitude };
}
