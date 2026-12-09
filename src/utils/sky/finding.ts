/**
 * How to find a point on the sky by eye: how far it is from the nearest
 * bright star or pattern people know, in fists held at arm's length, and
 * which way, as the sky looks facing the point on the evenings it's
 * highest.
 */
import { separation, stepToward, type Point } from "@/utils/sky/chart";
import { directionOf, facingFor, lookingToward } from "@/utils/sky/horizon";
import {
  landmarks,
  risesHighEnough,
  type Landmark,
} from "@/utils/sky/landmarks";

// A fist held at arm's length covers about 10° of sky, for most people.
const FIST = 10;
// A point farther than three fists from every landmark is easier to find
// from the chart than from one.
const FARTHEST = 3.25 * FIST;
// Each magnitude fainter counts as this many degrees farther, so a much
// brighter star a little farther away is the one to start from.
const PER_MAGNITUDE = 3;

const amounts: Record<number, string> = {
  0.5: "half a fist",
  1: "a fist",
  1.5: "a fist and a half",
  2: "two fists",
  2.5: "two and a half fists",
  3: "three fists",
};

/** Which way an offset on screen points, x to the right and y up, in words. */
function whichWay(x: number, y: number) {
  const sector = Math.round(Math.atan2(y, x) / (Math.PI / 4));
  return [
    "to the right of",
    "above and to the right of",
    "above",
    "above and to the left of",
    "to the left of",
    "below and to the left of",
    "below",
    "below and to the right of",
  ][(sector + 8) % 8];
}

// How far toward a landmark to look to see which way it is, in degrees.
const STEP = 5;

/**
 * Which way a point is from a landmark, in words, as they look facing the
 * point when it's highest, the way the finder chart faces. A landmark can be
 * behind someone facing the point, so this looks a short way from the point
 * toward it instead, as the chart's arrow toward the landmark does.
 */
function wayFrom(landmark: Point, point: Point, latitude: number) {
  const highest = point[0];
  const look = lookingToward(facingFor(point[1], latitude));
  const here = look(directionOf(point, highest, latitude));
  const toward = look(
    directionOf(stepToward(point, landmark, STEP), highest, latitude),
  );
  return here && toward && whichWay(here[0] - toward[0], here[1] - toward[1]);
}

/**
 * How to find a point on the sky from a landmark near it that rises high
 * enough, from a northern latitude, such as "About a fist at arm's length
 * to the left of Betelgeuse". It starts from the nearest, unless a brighter
 * one is only a little farther. Nothing if no landmark is near enough.
 */
export function howToFind(
  point: Point,
  latitude: number,
): { from: Landmark; text: string } | undefined {
  const away = (landmark: Landmark) => separation(landmark.point, point);
  const score = (landmark: Landmark) =>
    away(landmark) + landmark.magnitude * PER_MAGNITUDE;
  const [from] = landmarks
    .filter(
      (landmark) =>
        away(landmark) <= FARTHEST && risesHighEnough(landmark.point, latitude),
    )
    .sort((a, b) => score(a) - score(b));
  if (!from) return undefined;

  const fists = Math.round((away(from) / FIST) * 2) / 2;
  const way = wayFrom(from.point, point, latitude) ?? "from";
  const text =
    fists === 0
      ? `Just beside ${from.name}`
      : `About ${amounts[fists]} at arm’s length ${way} ${from.name}`;
  return { from, text };
}
