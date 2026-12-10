/** Where distances from Earth fall along the scale under the stage, from 0 at Earth to 1 at its far end. */
import { FURTHEST } from "@/utils/stars";
import type { Travel } from "./travel";

// How far along the scale the photograph is, so the scale runs a little past
// it to show stars behind it, unless there can be none.
const PHOTOGRAPH_ON_SCALE = 0.8;
// On the way to a galaxy, the stars take up this share of the scale and the
// rest of the way the remainder, after a break. In even light-years, every
// star would fall in the first fraction of a percent.
const STARS_ON_SCALE = 0.4;

/** How distances are laid out along the scale. */
export interface ScaleLayout {
  at: (lightYears: number) => number;
  lightYearsAt: (position: number) => number;
  /** The distance at the scale's far end, in light-years. */
  furthest: number;
  /** Where the photograph and as close as the reader can come are. */
  photograph: number;
  reach: number;
  /** Where the furthest star is, and whether the scale breaks there. */
  starsEnd: number;
  breaks: boolean;
}

/**
 * How the scale lays out distances: in even light-years, or on the way to a
 * galaxy, in even light-years through the stars and in much larger even
 * light-years from there to the galaxy.
 */
export function scaleSpacing(
  nebula: number,
  { closest, starsPassed }: Pick<Travel, "closest" | "starsPassed">,
): ScaleLayout {
  const furthest = Math.max(
    nebula,
    Math.min(nebula / PHOTOGRAPH_ON_SCALE, FURTHEST),
  );
  const stars = starsPassed ? STARS_ON_SCALE : 0;
  const at = (lightYears: number) =>
    lightYears < starsPassed
      ? (stars * lightYears) / starsPassed
      : stars +
        ((1 - stars) * (lightYears - starsPassed)) / (furthest - starsPassed);
  const lightYearsAt = (position: number) =>
    position < stars
      ? (position / stars) * starsPassed
      : starsPassed +
        ((position - stars) / (1 - stars)) * (furthest - starsPassed);
  return {
    at,
    lightYearsAt,
    furthest,
    photograph: at(nebula),
    reach: at(closest),
    starsEnd: stars,
    breaks: starsPassed > 0,
  };
}
