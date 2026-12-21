/** A star the reader has chosen in the 3D view, as its panel describes it. */
import type { StarDetails, Stars } from "@/utils/stars";

export interface ChosenStar {
  /** Its most likely distance and the range it probably lies in, in light-years. */
  likely: number;
  nearest: number;
  farthest: number;
  /** Its brightness as Gaia's G magnitude. */
  magnitude: number;
  /** More of Gaia's measurements, and what SIMBAD lists, when the image has them. */
  details?: StarDetails;
}

export function starAt(
  stars: Pick<Stars, "distance" | "nearest" | "farthest" | "magnitude">,
  index: number,
  details?: StarDetails,
): ChosenStar {
  return {
    likely: stars.distance[index],
    nearest: stars.nearest[index],
    farthest: stars.farthest[index],
    magnitude: stars.magnitude[index] / 1000,
    details,
  };
}
