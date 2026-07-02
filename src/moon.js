const SYNODIC_MONTH = 29.53058867;
// Reference new moon: 2000-01-06 18:14 UTC
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const MS_PER_DAY = 86400000;

export function moonPhase(date = new Date()) {
  const daysSinceRef = (date.getTime() - REF_NEW_MOON) / MS_PER_DAY;
  const age = ((daysSinceRef % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  const phase = age / SYNODIC_MONTH;
  const illumination = (1 - Math.cos(2 * Math.PI * phase)) / 2;
  return {
    age,
    phase,
    illumination,
    waxing: phase < 0.5
  };
}
