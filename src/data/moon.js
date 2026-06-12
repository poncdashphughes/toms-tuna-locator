// Moon phase — computed locally from the synodic cycle.
//
// The USNO API only gives nearest-quarter names (illumination came back as
// 0/50/100), while this calculation gives continuous illumination, works
// offline on a boat, and adds no network dependency.

const SYNODIC_MONTH = 29.53059;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

export function calculateMoonPhase(date = null) {
  const d = date ? new Date(`${date}T12:00:00Z`) : new Date();
  const diff = (d.getTime() - KNOWN_NEW_MOON) / (1000 * 60 * 60 * 24);
  const phase = ((diff % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;

  const illumination = (1 - Math.cos(2 * Math.PI * phase / SYNODIC_MONTH)) / 2 * 100;

  let phaseName;
  if (phase < 1.85) phaseName = 'New Moon';
  else if (phase < 7.38) phaseName = 'Waxing Crescent';
  else if (phase < 9.23) phaseName = 'First Quarter';
  else if (phase < 14.77) phaseName = 'Waxing Gibbous';
  else if (phase < 16.61) phaseName = 'Full Moon';
  else if (phase < 22.15) phaseName = 'Waning Gibbous';
  else if (phase < 23.99) phaseName = 'Last Quarter';
  else if (phase < 27.68) phaseName = 'Waning Crescent';
  else phaseName = 'New Moon';

  return { phase: phaseName, illumination: Math.round(illumination), phaseName };
}
