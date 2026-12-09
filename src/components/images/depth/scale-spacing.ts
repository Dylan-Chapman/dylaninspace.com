/** Where distances from Earth fall along the scale under the stage, from 0 at Earth to 1 at its far end. */
import type { Travel } from "./travel";

// How far along the scale the photograph is, so the scale runs a little past it.
const PHOTOGRAPH_ON_SCALE = 0.8;
// On the way to a galaxy, the stars take up this share of the scale, and the
// rest of the way the remainder, after a break. Without it, every star
// would fall in the first fraction of a percent.
const STARS_ON_SCALE = 0.4;

/**
 * Where distances fall along the scale: in even light-years, or on the way
 * to a galaxy, in even light-years through the stars, and in larger even
 * light-years from there.
 */
export function scaleSpacing(
  nebula: number,
  { closest, starsPassed }: Pick<Travel, "closest" | "starsPassed">,
) {
  const furthest = nebula / PHOTOGRAPH_ON_SCALE;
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
    /** The distance at the scale's far end, in light-years. */
    furthest,
    at,
    lightYearsAt,
    /** Where the photograph and as close as the reader can come are on the scale. */
    photograph: at(nebula),
    reach: at(closest),
    /** Where the scale breaks after the stars, on the way to a galaxy. */
    starsEnd: starsPassed ? stars : undefined,
  };
}
