/** Leaving out the faintest stars of a photograph that has very many. */
import { cropAround, type Crop } from "../../src/utils/crop.ts";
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
    }[];
  };
}

/** The part of the photograph file that each object's own trip in 3D shows. */
export function cropsWithTrips(entry: Entry, file: Size): Crop[] {
  const { NAXIS1: width, NAXIS2: height } = entry["plate-solve"];
  const scale = scaleOf({ width, height }, file);
  return (entry.object?.others ?? [])
    .filter((other) => other["trip-in-3d"])
    .map(({ simbad, outline }) => {
      if (!outline)
        throw new Error(
          `${simbad} has a trip in 3D, so it needs an outline for the script to keep the faint stars around it.`,
        );
      return cropAround(tracedOutline(scaledOutline(outline, scale)), file);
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
