/** Works out where the 3D view goes to show something worth finding, and how it flies there. */
import { eased } from "../shared/eased";
import type { Projection, Spot, StageSize } from "./projection";
import type { Travel } from "./travel";

// How much of the way to a star the reader goes, so it stands out from those
// around it without rushing at them, and how much of the way to the photograph
// at most, so it doesn't blur behind a star as far away as it is. Both chosen
// by eye.
const SHARE_OF_WAY = 0.8;
const CLOSEST_TO_PHOTOGRAPH = 0.8;
// How far from the middle a pair can end up, as a share of the stage's sides,
// and how many times the reader stops shorter to keep it there.
const WELL_INSIDE = 0.38;
const SHORTER_STOPS = 8;
// How much of the stage's shorter side an object fills.
const SHARE_OF_STAGE = 0.5;

// How long a flight takes: at least this many milliseconds, and longer for
// each pinch it covers and each stage's width it moves sideways. Slow enough
// to be comfortable on a large monitor.
const SHORTEST_MS = 3200;
const MS_PER_PINCH = 200;
const MS_PER_WIDTH = 1400;
const LONGEST_MS = 7000;

interface Around {
  travel: Travel;
  projection: Projection;
  stage: Pick<StageSize, "clientWidth" | "clientHeight">;
}

/**
 * Where to look at a star from, or at a pair, given where they are in the
 * view's space, with the one to describe first. A pair pulls apart on the way
 * when one star is much farther than the other, and the reader stops while
 * both are still well inside the stage.
 */
export function spotBeforeStars(
  stars: ArrayLike<number>[],
  { travel, projection, stage }: Around,
): Spot {
  const nearest = Math.min(...stars.map((star) => star[2]));
  const closest = Math.min(
    SHARE_OF_WAY * nearest,
    CLOSEST_TO_PHOTOGRAPH * projection.nebula,
  );
  const spotAt = (lightYears: number): Spot => {
    const along = travel.alongAt(lightYears);
    // Moving the view shifts a nearer star farther across the stage, so it
    // counts for more.
    const weights = stars.map((star) => 1 / (star[2] - lightYears));
    const total = weights.reduce((sum, weight) => sum + weight);
    const [x, y] = [0, 1].map((axis) =>
      stars.reduce(
        (sum, star, i) =>
          sum + (projection.middleOn(star)[axis] * weights[i]) / total,
        0,
      ),
    );
    const [insideX, insideY] = projection.within(along, x, y, stars[0]);
    return { along, x: insideX, y: insideY };
  };
  const bothInside = (spot: Spot) => {
    const { eye, aim } = projection.camera(spot);
    return stars.every((star) => {
      const [x, y] = projection.onStage(star, eye, aim, spot.along);
      return (
        Math.abs(x) <= WELL_INSIDE * stage.clientWidth &&
        Math.abs(y) <= WELL_INSIDE * stage.clientHeight
      );
    });
  };
  const spots = Array.from({ length: SHORTER_STOPS }, (_, i) =>
    spotAt(closest * (1 - i / SHORTER_STOPS)),
  );
  return (stars.length > 1 && spots.find(bothInside)) || spots[0];
}

/** Where to look at an object on the photograph from, given its middle and its size in the photograph's pixels. */
export function spotBeforeObject(
  { x, y, size }: { x: number; y: number; size: number },
  { travel, projection, stage }: Around,
): Spot {
  const filled =
    Math.min(stage.clientWidth, stage.clientHeight) * SHARE_OF_STAGE;
  const share = 1 - size / filled / projection.photoPixelsPerPixel(0);
  const lightYears = projection.nebula * Math.max(0, share);
  return { along: travel.alongAt(lightYears), x, y };
}

/** The way from one spot to another. `at` takes how much of its time has gone, from 0 to 1. */
export function flightBetween(
  from: Spot,
  to: Spot,
  { travel, projection, stage }: Around,
) {
  const { lightYearsFromEarth, pinchesAt } = travel;
  const [near, far] = [from, to].map(({ along }) => lightYearsFromEarth(along));
  const pinches = Math.abs(pinchesAt(to.along) - pinchesAt(from.along));
  const widths =
    Math.hypot(to.x - from.x, to.y - from.y) /
    projection.photoPixelsPerPixel(Math.min(from.along, to.along)) /
    stage.clientWidth;
  const still = pinches < 0.01 && widths < 0.01;

  return {
    to,
    duration: still
      ? 0
      : Math.min(
          LONGEST_MS,
          SHORTEST_MS + pinches * MS_PER_PINCH + widths * MS_PER_WIDTH,
        ),
    at(time: number): Spot {
      if (time >= 1) return to;
      const through = eased(time);
      const along = from.along + (to.along - from.along) * through;
      // Sideways in step with the light-years, so the reader flies straight.
      const moved =
        near === far
          ? through
          : (lightYearsFromEarth(along) - near) / (far - near);
      return {
        along,
        x: from.x + (to.x - from.x) * moved,
        y: from.y + (to.y - from.y) * moved,
      };
    },
  };
}

export type Flight = ReturnType<typeof flightBetween>;
