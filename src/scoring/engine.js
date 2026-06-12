// Main scoring engine — combines all factors per zone

import { getEffectiveWeights } from './weights.js';
import { scoreSSTMatch, scoreSSTFront } from './temperature.js';
import { scoreChlorophyll } from './productivity.js';
import { scoreCurrentSpeed, scoreSalinity, scoreMixedLayerDepth } from './currents.js';
import { scoreStructure } from './structure.js';
import { scoreWind, scorePressureTrend, scoreWaveHeight, scoreMoonPhase, scoreSeasonalPhase } from './conditions.js';
import { extractZoneData } from '@/data/orchestrator.js';

// Score a single zone with all available data
export function scoreZone(zone, data, speciesPrefs, hasCMEMS = false) {
  const weights = getEffectiveWeights(hasCMEMS);

  const factors = {
    sstMatch:          scoreSSTMatch(data.sst, speciesPrefs),
    sstFrontProximity: scoreSSTFront(data.sstGradient),
    chlorophyllMatch:  scoreChlorophyll(data.chlorophyll, speciesPrefs),
    sshAnomaly:        { score: 0, confidence: 0, value: null }, // Future: CMEMS
    currentSpeed:      scoreCurrentSpeed(data.currentSpeed),
    salinity:          scoreSalinity(data.salinity, speciesPrefs),
    structureBonus:    scoreStructure(zone),
    mixedLayerDepth:   scoreMixedLayerDepth(data.mld),
    windConditions:    scoreWind(data.windSpeedKnots),
    pressureTrend:     scorePressureTrend(data.pressureChange3h),
    waveHeight:        scoreWaveHeight(data.waveHeight),
    moonPhase:         scoreMoonPhase(data.moonIllumination),
    seasonalPhase:     scoreSeasonalPhase(data.month, speciesPrefs),
  };

  // Weighted sum, only counting factors with confidence > 0
  let totalWeight = 0;
  let totalScore = 0;
  const breakdown = {};

  for (const [key, factor] of Object.entries(factors)) {
    const weight = weights[key] || 0;
    if (factor.confidence > 0 && weight > 0) {
      totalScore += factor.score * weight;
      totalWeight += weight;
    }
    breakdown[key] = { ...factor, weight };
  }

  // Normalize by actual weight used (handles missing data gracefully)
  const normalizedScore = totalWeight > 0 ? totalScore / totalWeight : 0;
  const maxPossibleWeight = Object.values(weights).reduce((a, b) => a + b, 0);
  const dataCompleteness = totalWeight / maxPossibleWeight;

  return {
    zoneId: zone.id,
    score: normalizedScore,
    dataCompleteness,
    breakdown,
    rawData: data,
  };
}

// Score all zones with fetched data
export function scoreAllZones(zones, allData, speciesPrefs, hasCMEMS = false) {
  return zones.map(zone => {
    const data = extractZoneData(zone, allData);
    const scored = scoreZone(zone, data, speciesPrefs, hasCMEMS);
    return { zone, ...scored };
  }).sort((a, b) => b.score - a.score);
}
