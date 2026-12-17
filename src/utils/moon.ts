export const SYNODIC_MONTH = 29.530588853; // days

/** The full moon's average width on the sky, in degrees. */
export const MOON_WIDTH = 0.52;
/** How wide the moon is drawn beside a date or a photograph, in pixels. */
export const MOON_PIXELS = 28;
const DAY = 86_400_000;
const RADIANS = Math.PI / 180;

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

/**
 * The moon's phase at a moment, worked out from where the moon and sun are
 * in the sky. The moon's orbit speeds it up and slows it down, so counting
 * whole lunar months from a known new moon can be off by half a day; this
 * follows the six largest of those changes, from Jean Meeus's "Astronomical
 * Algorithms" (chapter 48), which keeps the share of the disc that's lit
 * within about a percent.
 */
export function moonPhase(date: Date) {
  // Centuries since noon on January 1, 2000.
  const t = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / DAY / 36_525;
  // How far the moon is ahead of the sun on average, and where the sun and
  // the moon are in their own uneven orbits, in degrees.
  const d = (297.8501921 + 445_267.1114034 * t) * RADIANS;
  const m = (357.5291092 + 35_999.0502909 * t) * RADIANS;
  const mm = (134.9633964 + 477_198.8675055 * t) * RADIANS;
  // How far the moon actually is ahead of the sun: 0 at new moon, 180 at full.
  const elongation =
    d / RADIANS +
    6.289 * Math.sin(mm) -
    2.1 * Math.sin(m) +
    1.274 * Math.sin(2 * d - mm) +
    0.658 * Math.sin(2 * d) +
    0.214 * Math.sin(2 * mm) +
    0.11 * Math.sin(d);
  const fraction = (((elongation / 360) % 1) + 1) % 1;
  const illumination = (1 - Math.cos(fraction * 2 * Math.PI)) / 2;
  // Which of the eight named phases is nearest, counting from the new moon.
  const step = Math.round(fraction * 8) % 8;
  return {
    /** How far through its month the moon is, in days since the new moon. */
    age: fraction * SYNODIC_MONTH,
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
