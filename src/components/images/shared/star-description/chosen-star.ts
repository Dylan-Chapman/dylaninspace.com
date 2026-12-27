/** A star the reader has chosen in the 3D view, as its panel describes it. */
import { NO_COLOR, type StarDetails, type Stars } from "@/utils/stars";

export interface ChosenStar {
  /** Its most likely distance and the range it probably lies in, in light-years. */
  likely: number;
  nearest: number;
  farthest: number;
  /** Its brightness as Gaia's G magnitude. */
  magnitude: number;
  /** Its color as Gaia measured it, higher for redder stars. */
  color?: number;
  /** More of Gaia's measurements, and what SIMBAD lists, when the image has them. */
  details?: StarDetails;
}

export function starAt(
  stars: Pick<
    Stars,
    "distance" | "nearest" | "farthest" | "magnitude" | "color"
  >,
  index: number,
  details?: StarDetails,
): ChosenStar {
  return {
    likely: stars.distance[index],
    nearest: stars.nearest[index],
    farthest: stars.farthest[index],
    magnitude: stars.magnitude[index] / 1000,
    color:
      stars.color[index] === NO_COLOR ? undefined : stars.color[index] / 1000,
    details,
  };
}
