/** The contents of stars.bin and star-details.json for the fetched stars. */
import {
  NO_COLOR,
  writeStars,
  type PhotographedStar,
} from "../../src/utils/stars.ts";
import type { FetchedStar } from "./build-stars.ts";

// Distances are saved as whole light-years in 16 bits, so anything further
// than 65,535 light-years is saved as that.
export const FURTHEST = 65535;

export function savedLightYears(lightYears: number): number {
  return Math.min(FURTHEST, Math.round(lightYears));
}

export function starsBin(
  stars: FetchedStar[],
  photographed: PhotographedStar,
): Uint8Array<ArrayBuffer> {
  return writeStars({
    count: stars.length,
    photographed,
    x: Float32Array.from(stars, (star) => star.x),
    y: Float32Array.from(stars, (star) => star.y),
    distance: Uint16Array.from(stars, (star) => savedLightYears(star.distance)),
    nearest: Uint16Array.from(stars, (star) => savedLightYears(star.nearest)),
    farthest: Uint16Array.from(stars, (star) => savedLightYears(star.farthest)),
    magnitude: Uint16Array.from(stars, (star) =>
      Math.round(star.magnitude * 1000),
    ),
    color: Int16Array.from(stars, (star) =>
      star.color == null ? NO_COLOR : Math.round(star.color * 1000),
    ),
  });
}

// One star to a line, so a diff of two fetches shows which stars changed.
export function starDetailsJson(stars: FetchedStar[]): string {
  return `[\n${stars.map((star) => JSON.stringify(star.details)).join(",\n")}\n]\n`;
}
