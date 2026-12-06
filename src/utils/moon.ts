export const SYNODIC_MONTH = 29.530588853; // days
// A reference new moon: 2000-01-06 18:14 UTC.
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const DAY = 86_400_000;

const NAMES = [
  "New moon",
  "Waxing crescent",
  "First quarter",
  "Waxing gibbous",
  "Full moon",
  "Waning gibbous",
  "Last quarter",
  "Waning crescent",
] as const;

/** Approximate phase (good to within a few hours; plenty for a footer). */
export function moonPhase(date: Date) {
  const days = (date.getTime() - KNOWN_NEW_MOON) / DAY;
  const age = ((days % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  const fraction = age / SYNODIC_MONTH;
  const illumination = (1 - Math.cos(fraction * 2 * Math.PI)) / 2;
  // Which of the eight named phases is nearest, counting from the new moon.
  const step = Math.round(fraction * 8) % 8;
  return {
    age,
    fraction,
    step,
    name: NAMES[step],
    illuminationPct: Math.round(illumination * 100),
  };
}

/**
 * The middle of the night that begins on the evening of a date, at a
 * longitude (west of Greenwich below zero). A date written in frontmatter is
 * read as midnight UTC at the start of that day, which in the Americas is
 * still the evening before; the moon for a night of observing should be the
 * one in that night's sky.
 */
export function nightOf(date: Date, longitude: number) {
  const day = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
  // Local midnight comes four minutes later for each degree west.
  return new Date(day + (24 - longitude / 15) * 3_600_000);
}

/**
 * SVG path (unit circle, centered at 0,0) of the lit part of the moon as seen
 * from the northern hemisphere: lit on the right while waxing.
 */
export function moonPath(age: number) {
  const fraction = age / SYNODIC_MONTH;
  const waxing = fraction < 0.5;
  // Terminator is an ellipse whose x-radius runs 1 → 0 → 1 across each half.
  const k = Math.cos(fraction * 2 * Math.PI);
  const rx = Math.abs(k).toFixed(4);
  const outerSweep = waxing ? 1 : 0;
  // Crescent (k > 0) bulges toward the lit limb; gibbous bulges away.
  const innerSweep = k > 0 ? (waxing ? 0 : 1) : waxing ? 1 : 0;
  return `M0 -1 A1 1 0 0 ${outerSweep} 0 1 A${rx} 1 0 0 ${innerSweep} 0 -1Z`;
}
