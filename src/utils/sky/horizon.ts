/**
 * Where points on the sky are from a northern latitude, and how they look
 * drawn flat, facing south or north with the horizon straight across.
 */
import type { Point } from "@/utils/sky/chart";

const RADIANS = Math.PI / 180;

/** A direction from the ground, as a unit vector of east, north and up. */
export type Direction = [east: number, north: number, up: number];

/**
 * Which way a point on the sky is from a latitude at the moment the right
 * ascension `highest` crosses the meridian, the line from north to south
 * through the point overhead.
 */
export function directionOf(
  [ra, dec]: Point,
  highest: number,
  latitude: number,
): Direction {
  const hourAngle = (highest - ra) * RADIANS;
  const d = dec * RADIANS;
  const l = latitude * RADIANS;
  return [
    -Math.cos(d) * Math.sin(hourAngle),
    Math.sin(d) * Math.cos(l) - Math.cos(d) * Math.cos(hourAngle) * Math.sin(l),
    Math.sin(l) * Math.sin(d) + Math.cos(l) * Math.cos(d) * Math.cos(hourAngle),
  ];
}

/** Which way to face to see a point when it's highest, south or north. */
export const facingFor = (dec: number, latitude: number): "south" | "north" =>
  dec < latitude ? "south" : "north";

/** How high a point on the sky gets from a latitude, in degrees. */
export const highestAltitude = (dec: number, latitude: number) =>
  90 - Math.abs(latitude - dec);

/** How high a direction is above the horizon, in degrees. */
export const altitudeOf = ([, , up]: Direction) => Math.asin(up) / RADIANS;

/**
 * The sky drawn flat facing south or north, with the stereographic
 * projection, which keeps the shapes of constellations true. The horizon is
 * a straight line through the middle of the view: positions come out with x
 * to the right and y up, where 2 is 90° from straight ahead. A direction is
 * left out when the cosine of its angle from straight ahead is below
 * `-behind`, so only a little of the sky behind the viewer is drawn.
 */
export function lookingToward(facing: "south" | "north", behind = 0.3) {
  const ahead = facing === "north" ? 1 : -1;
  return ([east, north, up]: Direction): Point | undefined => {
    const forward = ahead * north;
    if (forward < -behind) return undefined;
    return [(2 * ahead * east) / (1 + forward), (2 * up) / (1 + forward)];
  };
}
