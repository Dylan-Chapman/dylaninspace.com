/** Where a distance falls along the side view's axis, and the distances the axis marks. */
import { withCommas } from "./number-words";

// Below this ratio between the farthest and nearest objects, an axis in plain
// light-years from Earth keeps the objects apart. Past it, the nearer ones
// would crowd together at Earth, so each step of the axis is ten times
// farther than the one before.
const WIDEST_EVEN_RANGE = 20;

// An axis in powers of ten names every other mark when it has more than this
// many, so the names don't run into each other.
const MOST_NAMED_MARKS = 5;

// An axis in powers of ten can't reach Earth, so Earth goes this share of the
// axis before its first mark, far enough for their names not to touch.
export const EARTH_GAP = 0.1;

export interface DepthScale {
  /** "even" counts light-years from Earth; "powers" steps by powers of ten. */
  kind: "even" | "powers";
  /** How far along the axis a distance is, from 0 at its start to 1 at its end. */
  at: (distance: number) => number;
  /** The distances the axis marks, Earth first, and whether each one is named. */
  marks: { distance: number; named: boolean }[];
}

/**
 * The axis for objects at `objects` light-years, with stars at `stars`. The
 * objects decide the kind of axis. Both start at Earth. An even axis ends at
 * a round distance past the farthest object, so stars farther than that are
 * left off. An axis in powers of ten jumps from Earth to the power of ten
 * below the nearest star, or the nearest object without stars, and ends at
 * the farthest object.
 */
export function depthScale(objects: number[], stars: number[]): DepthScale {
  const nearest = Math.min(...objects);
  const farthest = Math.max(...objects);
  if (farthest / nearest < WIDEST_EVEN_RANGE) {
    const step = roundStep(farthest / 4);
    const end = Math.ceil(farthest / step) * step;
    return {
      kind: "even",
      at: (distance) => distance / end,
      marks: Array.from({ length: end / step + 1 }, (_, i) => ({
        distance: i * step,
        named: true,
      })),
    };
  }
  const start = Math.floor(Math.log10(Math.min(nearest, ...stars)));
  const end = Math.log10(farthest);
  const powers = Array.from(
    { length: Math.floor(end) - start + 1 },
    (_, i) => start + i,
  );
  const everyOther = powers.length > MOST_NAMED_MARKS;
  return {
    kind: "powers",
    at: (distance) =>
      distance === 0
        ? 0
        : EARTH_GAP +
          ((1 - EARTH_GAP) * (Math.log10(distance) - start)) / (end - start),
    marks: [
      { distance: 0, named: true },
      ...powers.map((power, i) => ({
        distance: 10 ** power,
        named: !everyOther || i % 2 === 0,
      })),
    ],
  };
}

// The step between marks: 1, 2, 3 or 5 times a power of ten, the smallest
// at least `rough`.
function roundStep(rough: number) {
  const power = 10 ** Math.floor(Math.log10(rough));
  const factor = [1, 2, 3, 5, 10].find((factor) => factor * power >= rough)!;
  return factor * power;
}

/** A mark's name on the axis: "Earth", "6,000", "10 million", "1 billion". */
export function markName(distance: number) {
  if (distance === 0) return "Earth";
  if (distance >= 1e9) return `${distance / 1e9} billion`;
  if (distance >= 1e6) return `${distance / 1e6} million`;
  return withCommas(distance);
}
