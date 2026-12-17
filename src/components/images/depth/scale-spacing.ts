/** Where the reader falls along the scale under the stage, from 0 at its start to 1 at its far end. */
import { FARTHEST_SAVED } from "@/utils/stars";
import type { Travel } from "./travel";

// How far along the scale the photograph is, so the scale runs a little past
// it to show stars behind it, unless there can be none.
const PHOTOGRAPH_ON_SCALE = 0.8;
// On the way to a galaxy, the stars take up this share of the scale and the
// rest of the way the remainder, after a break. In even light-years, every
// star would fall in the first fraction of a percent.
const STARS_ON_SCALE = 0.4;
// With the trip in from the ground, its view narrowing down to the
// photograph's takes this share of the scale before the distances start.
// Chosen by eye.
const TRIP_ON_SCALE = 0.15;

/** How distances are laid out along the scale. */
export interface ScaleLayout {
  at: (lightYears: number) => number;
  lightYearsAt: (position: number) => number;
  /** Where a point along the way is, on the trip or past Earth, and back. */
  onScale: (along: number) => number;
  alongOn: (position: number) => number;
  /** Where the trip's narrowing view ends at the photograph's, or 0 without a trip. */
  tripEnd: number;
  /** The distance at the scale's far end, in light-years. */
  lightYearsAtEnd: number;
  /** Where the photograph and as close as the reader can come are. */
  photograph: number;
  reach: number;
  /** Where the farthest star is, and whether the scale breaks there. */
  starsEnd: number;
  breaks: boolean;
}

/**
 * How the scale lays out the way: evenly through the trip in from the
 * ground, if there is one, then distances in even light-years, or on the way
 * to a galaxy, in even light-years through the stars and in much larger even
 * light-years from there to the galaxy.
 */
export function scaleSpacing(
  nebula: number,
  travel: Pick<
    Travel,
    | "closest"
    | "starsPassed"
    | "start"
    | "tripAt"
    | "alongInTrip"
    | "alongAt"
    | "lightYearsFromEarth"
  >,
): ScaleLayout {
  const { closest, starsPassed, start } = travel;
  const tripEnd = start < 0 ? TRIP_ON_SCALE : 0;
  const pastTrip = (share: number) => tripEnd + (1 - tripEnd) * share;
  const lightYearsAtEnd = Math.max(
    nebula,
    Math.min(nebula / PHOTOGRAPH_ON_SCALE, FARTHEST_SAVED),
  );
  const stars = starsPassed ? STARS_ON_SCALE : 0;
  const at = (lightYears: number) =>
    pastTrip(
      lightYears < starsPassed
        ? (stars * lightYears) / starsPassed
        : stars +
            ((1 - stars) * (lightYears - starsPassed)) /
              (lightYearsAtEnd - starsPassed),
    );
  const lightYearsAt = (position: number) => {
    const share = (position - tripEnd) / (1 - tripEnd);
    return share < stars
      ? (share / stars) * starsPassed
      : starsPassed +
          ((share - stars) / (1 - stars)) * (lightYearsAtEnd - starsPassed);
  };
  return {
    at,
    lightYearsAt,
    onScale: (along) =>
      along < 0
        ? tripEnd * travel.tripAt(along)
        : at(travel.lightYearsFromEarth(along)),
    alongOn: (position) =>
      position < tripEnd
        ? travel.alongInTrip(position / tripEnd)
        : travel.alongAt(lightYearsAt(position)),
    tripEnd,
    lightYearsAtEnd,
    photograph: at(nebula),
    reach: at(closest),
    starsEnd: pastTrip(stars),
    breaks: starsPassed > 0,
  };
}
