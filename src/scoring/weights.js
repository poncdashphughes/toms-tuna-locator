// Configurable scoring weights for all factors

export const DEFAULT_WEIGHTS = {
  // Tier 1 (Essential) — 60% total
  sstMatch:          0.20,
  sstFrontProximity: 0.15,
  chlorophyllMatch:  0.15,
  sshAnomaly:        0.10,  // 0 if CMEMS unavailable

  // Tier 2 (Important) — 25% total
  currentSpeed:      0.07,
  salinity:          0.06,
  structureBonus:    0.07,
  mixedLayerDepth:   0.05,

  // Tier 3 (Contextual) — 15% total
  windConditions:    0.04,
  pressureTrend:     0.03,
  waveHeight:        0.03,
  moonPhase:         0.02,
  seasonalPhase:     0.03,
};

// When CMEMS is unavailable, redistribute SSH weight to Tier 1 factors
export function getEffectiveWeights(hasCMEMS) {
  const w = { ...DEFAULT_WEIGHTS };
  if (!hasCMEMS) {
    w.sstMatch += 0.04;
    w.sstFrontProximity += 0.03;
    w.chlorophyllMatch += 0.03;
    w.sshAnomaly = 0;
  }
  return w;
}
