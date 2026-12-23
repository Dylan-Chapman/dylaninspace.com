/** Leaving out the faintest stars of a photograph that has very many. */
import { outlineAround } from "../../src/utils/outline-around.ts";
import { cropAround, type Crop } from "./crop.ts";
import {
  scaledOutline,
  scaleOf,
  type MeasuredSolve,
  type Size,
} from "../../src/utils/measured-pixels.ts";
import {
  tracedOutline,
  type TracedOutline,
} from "../../src/utils/other-objects.ts";
import type { FetchedStar } from "./build-stars.ts";

// How far past each edge of a trip's crop to keep faint stars, as a fraction
// of its size, since they come into view as the reader moves sideways.
const MARGIN = 0.05;

/** What the star script reads of an entry to find its trips. */
interface Entry {
  "plate-solve": MeasuredSolve;
  object?: {
    others?: {
      simbad: string;
      outline?: TracedOutline;
      "trip-in-3d"?: boolean;
      "trip-in-3d-with"?: string;
    }[];
  };
}

/** The part of the photograph file that each object's own trip in 3D shows. */
export function cropsWithTrips(entry: Entry, file: Size): Crop[] {
  const { NAXIS1: width, NAXIS2: height } = entry["plate-solve"];
  const scale = scaleOf({ width, height }, file);
  const others = entry.object?.others ?? [];
  const outlineOf = ({ simbad, outline }: (typeof others)[number]) => {
    if (!outline)
      throw new Error(
        `${simbad} has a trip in 3D, so it needs an outline for the script to keep the faint stars around it.`,
      );
    return tracedOutline(scaledOutline(outline, scale));
  };
  return others
    .filter((other) => other["trip-in-3d"])
    .map((first) => {
      const sharing = others.filter(
        (other) => other["trip-in-3d-with"] === first.simbad,
      );
      return cropAround(
        sharing.length
          ? outlineAround([first, ...sharing].map(outlineOf))
          : outlineOf(first),
        file,
      );
    });
}

/**
 * The stars no fainter than magnitude `faintest`, along with any fainter ones
 * that SIMBAD or Wikipedia names or that are in one of the crops. Trips to
 * the crops come much closer to faint stars than the photograph's own trip.
 */
export function starsToSave(
  stars: FetchedStar[],
  faintest: number,
  crops: Crop[],
): FetchedStar[] {
  return stars.filter(
    ({ magnitude, details, x, y }) =>
      magnitude <= faintest ||
      details.simbad ||
      details.wikipedia ||
      crops.some((crop) => isNear(crop, x, y)),
  );
}

function isNear({ left, top, width, height }: Crop, x: number, y: number) {
  const across = MARGIN * width;
  const down = MARGIN * height;
  return (
    x >= left - across &&
    x <= left + width + across &&
    y >= top - down &&
    y <= top + height + down
  );
}
