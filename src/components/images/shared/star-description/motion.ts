/** Say how fast a star moves across the sky, when Gaia saw it move unusually fast. */
import { withCommas } from "@/utils/number-words";
import {
  fitsPoorly,
  MEASURED_WELL,
  parallaxStrength,
} from "@/utils/stellar-distance";
import type { ChosenStar } from "./chosen-star";

// The full Moon's average width, in thousandths of an arcsecond.
const MOON_WIDTH = 1_865_000;
// A star one light-year away that moves a thousandth of an arcsecond a year
// moves this many kilometers a second.
const KILOMETERS_A_SECOND = 0.0014534;

/**
 * How long the star takes to move by the full Moon's width, and its speed
 * when Gaia measured its distance well. The speed is a least one, since the
 * star may also be moving toward us or away, and it's worked out at the
 * nearest the star is likely to be.
 */
export function motionSentence({ nearest, details }: ChosenStar) {
  const motion = details?.properMotion;
  if (!motion) return undefined;
  const years = Number((MOON_WIDTH / motion).toPrecision(2));
  const across = `It moves unusually quickly across our sky, by the width of the full Moon about every ${withCommas(years)} years.`;
  if (parallaxStrength(details) < MEASURED_WELL || fitsPoorly(details))
    return across;
  const speed = roundedDown(KILOMETERS_A_SECOND * motion * nearest);
  return `${across} That’s at least ${speed} kilometers a second.`;
}

/** A speed to two figures, never rounded up, so "at least" stays true. */
function roundedDown(speed: number) {
  const step = 10 ** Math.max(0, Math.floor(Math.log10(speed)) - 1);
  return Math.floor(speed / step) * step;
}
