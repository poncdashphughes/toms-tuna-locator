// Chlorophyll-a scoring — log-scale match to species preferences

export function scoreChlorophyll(actualChlA, speciesPrefs) {
  if (actualChlA === null || actualChlA === undefined || isNaN(actualChlA) || actualChlA <= 0) {
    return { score: 0, confidence: 0, value: null };
  }

  const { min, max, optimal } = speciesPrefs.chlorophyll;

  // Chlorophyll is log-normally distributed, use log scale
  const logActual = Math.log10(Math.max(0.01, actualChlA));
  const logOptimal = Math.log10(Math.max(0.01, optimal));
  const logMin = Math.log10(Math.max(0.01, min));
  const logMax = Math.log10(Math.max(0.01, max));
  const logRange = logMax - logMin;

  if (logRange === 0) return { score: 0.5, confidence: 1, value: actualChlA };

  const deviation = Math.abs(logActual - logOptimal) / (logRange / 2);
  const score = Math.max(0, 1 - deviation);

  return { score, confidence: 1, value: actualChlA };
}
