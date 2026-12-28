/** Works out where the 3D view goes to show something worth finding, and how it flies there. */
import { eased } from "../shared/eased";
import { journeyBetween } from "../shared/journey";
import type { Projection, Spot, StageSize } from "./projection";
import type { Travel } from "./travel";

// How much of the way to a star the reader goes, so it stands out from those
// around it without rushing at them, and how much of the way to the photograph
// at most, so it doesn't blur behind a star as far away as it is. Both chosen
// by eye.
const SHARE_OF_WAY = 0.7;
const CLOSEST_TO_PHOTOGRAPH = 0.65;
// How far from the middle a pair can end up, as a share of the stage's sides,
// and how many times the reader stops shorter to keep it there, the last at
// Earth.
const WELL_INSIDE = 0.38;
const SHORTER_STOPS = 8;
// How much of the stage's shorter side an object fills.
const SHARE_OF_STAGE = 0.4;

// How long a flight takes, in milliseconds: at least this long, and longer
// for the length of its journey over the photograph and for the share of the
// way to the photograph it covers. Slow enough to be comfortable on a large
// monitor.
const SHORTEST_MS = 3200;
const MS_PER_LENGTH = 2300;
const MS_FOR_WHOLE_WAY = 2000;
const LONGEST_MS = 8500;
// Stars beside the reader dim over this long as a flight starts, and come back
// as it ends.
const DIM_MS = 500;

export interface Around {
  travel: Travel;
  projection: Projection;
  stage: Pick<StageSize, "clientWidth" | "clientHeight">;
}

/**
 * Where to look at a star from, or at a pair, given where they are in the
 * view's space, with the one to describe first. A pair pulls apart on the way
 * when one star is much farther than the other, and the reader stops while
 * both are still well inside the stage, or stays at Earth if they never are.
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
  const spots = Array.from({ length: SHORTER_STOPS + 1 }, (_, i) =>
    spotAt(closest * (1 - i / SHORTER_STOPS)),
  );
  if (stars.length === 1) return spots[0];
  return spots.find(bothInside) ?? spots[SHORTER_STOPS];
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

/**
 * The way from one spot to another. It moves and closes in over the
 * photograph together, as a journey over the flat photograph does, pulling
 * back a little between places far apart. To or from the stars in front of a
 * galaxy, where the photograph hardly changes, it goes straight instead.
 * `at` takes how much of its time has gone, from 0 to 1.
 */
export function flightBetween(
  from: Spot,
  to: Spot,
  { travel, projection, stage }: Around,
) {
  const { lightYearsFromEarth, alongAt, starsPassed } = travel;
  const { nebula, photoPixelsPerPixel } = projection;
  const [near, far] = [from, to].map(({ along }) => lightYearsFromEarth(along));
  const lookFrom = ({ along, x, y }: Spot) => ({
    x,
    y,
    scale: 1 / photoPixelsPerPixel(along),
  });
  const journey = journeyBetween(
    lookFrom(from),
    lookFrom(to),
    stage.clientWidth,
  );
  const whole = photoPixelsPerPixel(0);
  const overPhotograph = (through: number): Spot => {
    const { x, y, scale } = journey.at(through);
    const lightYears = nebula * (1 - 1 / scale / whole);
    return { along: alongAt(Math.max(starsPassed, lightYears)), x, y };
  };
  const straight = (through: number): Spot => {
    const along = from.along + (to.along - from.along) * through;
    // Sideways in step with the light-years, so the line is straight.
    const moved =
      near === far
        ? through
        : (lightYearsFromEarth(along) - near) / (far - near);
    return {
      along,
      x: from.x + (to.x - from.x) * moved,
      y: from.y + (to.y - from.y) * moved,
    };
  };
  const path = Math.min(near, far) < starsPassed ? straight : overPhotograph;
  const share = Math.abs(to.along - from.along);
  const duration =
    journey.length < 0.01 && share < 1e-4
      ? 0
      : Math.min(
          LONGEST_MS,
          SHORTEST_MS +
            journey.length * MS_PER_LENGTH +
            share * MS_FOR_WHOLE_WAY,
        );

  return {
    to,
    duration,
    at: (time: number): Spot => (time >= 1 ? to : path(eased(time))),
    /** How much stars right beside the reader are dimmed, from 0 to 1, so none flashes as the reader passes it or backs away from it. */
    dimsBesideAt: (time: number) =>
      Math.max(
        0,
        Math.min(
          1,
          (time * duration) / DIM_MS,
          ((1 - time) * duration) / DIM_MS,
        ),
      ),
  };
}

export type Flight = ReturnType<typeof flightBetween>;
