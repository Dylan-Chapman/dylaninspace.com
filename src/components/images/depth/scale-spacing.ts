/** Where distances from Earth fall along the scale under the stage, from 0 at Earth to 1 at its far end. */
import { FURTHEST } from "@/utils/stars";
import type { Travel } from "./travel";

// How far along the scale the photograph is, so the scale runs a little past
// it to show stars behind it, unless there can be none.
const PHOTOGRAPH_ON_SCALE = 0.8;
// On the way to a galaxy, while the reader is among the stars, the stars
// take up this share of the scale and the rest of the way the remainder,
// after a break. In even light-years, every star would fall in the first
// fraction of a percent.
const STARS_ON_SCALE = 0.4;

/** One way of laying distances out along the scale. */
export interface ScaleLayout {
  at: (lightYears: number) => number;
  lightYearsAt: (position: number) => number;
  /** Where the photograph and as close as the reader can come are. */
  photograph: number;
  reach: number;
  /** Where the furthest star is, and how strongly the scale breaks there, from 0 to 1. */
  starsEnd: number;
  breaks: number;
}

/**
 * How the scale lays out distances: in even light-years, or on the way to a
 * galaxy, while the reader is among the stars, in even light-years through
 * the stars and in much larger even light-years from there to the galaxy.
 */
export function scaleSpacing(
  nebula: number,
  { closest, starsPassed }: Pick<Travel, "closest" | "starsPassed">,
) {
  const furthest = Math.max(
    nebula,
    Math.min(nebula / PHOTOGRAPH_ON_SCALE, FURTHEST),
  );

  // A layout giving the stars `stars` of the scale, breaking after them if
  // that's more than their true share.
  function layout(stars: number, breaks: number): ScaleLayout {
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
      photograph: at(nebula),
      reach: at(closest),
      starsEnd: at(starsPassed),
      breaks,
    };
  }

  const even = layout(starsPassed / furthest, 0);
  const amongStars = starsPassed ? layout(STARS_ON_SCALE, 1) : even;
  return {
    /** The distance at the scale's far end, in light-years. */
    furthest,
    /** The layout once past the stars, and the one while among them. */
    even,
    amongStars,
    /** Whether the scale shows the stars apart from the rest of the way. */
    zoomsIn: (lightYears: number) => lightYears < starsPassed,
  };
}

/**
 * The scale partway, by `share` from 0 to 1, from one layout to another, as
 * it zooms between them. A place picked on it meanwhile is read as on the
 * layout it's heading for.
 */
export function between(
  from: ScaleLayout,
  to: ScaleLayout,
  share: number,
): ScaleLayout {
  const mix = (a: number, b: number) => a + (b - a) * share;
  return {
    at: (lightYears) => mix(from.at(lightYears), to.at(lightYears)),
    lightYearsAt: to.lightYearsAt,
    photograph: mix(from.photograph, to.photograph),
    reach: mix(from.reach, to.reach),
    starsEnd: mix(from.starsEnd, to.starsEnd),
    breaks: mix(from.breaks, to.breaks),
  };
}
