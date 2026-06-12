// Bathymetric structure scoring

const STRUCTURE_SCORES = {
  canyon:  1.0,   // Submarine canyons — prime tuna habitat
  bump:    0.9,   // Charleston Bump etc — current deflectors
  dropoff: 0.9,   // Continental shelf drop-offs
  bank:    0.85,  // Georges Bank etc — shallow productivity
  channel: 0.75,  // Deep channels
  shelf:   0.7,   // Shelf edges — upwelling zones
  open:    0.3,   // Open water — less structure
};

export function scoreStructure(zone) {
  const score = STRUCTURE_SCORES[zone.structureType] || 0.3;
  return { score, confidence: 1, value: zone.structureType };
}
