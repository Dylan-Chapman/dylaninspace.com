/** The contents of stars.bin and star-details.json for the fetched stars. */
import {
  NO_COLOR,
  writeStars,
  type PhotographedStar,
  type Stars,
} from "../../src/utils/stars.ts";
import type { FetchedStar } from "./build-stars.ts";

export function starsBin(
  stars: FetchedStar[],
  photographed: PhotographedStar,
  placedOn: Stars["placedOn"],
): Uint8Array<ArrayBuffer> {
  return writeStars({
    count: stars.length,
    photographed,
    placedOn,
    x: Float32Array.from(stars, (star) => star.x),
    y: Float32Array.from(stars, (star) => star.y),
    distance: Float32Array.from(stars, (star) => star.distance),
    nearest: Float32Array.from(stars, (star) => star.nearest),
    farthest: Float32Array.from(stars, (star) => star.farthest),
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
