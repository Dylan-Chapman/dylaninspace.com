/** Find unusual stars while the whole photograph is available at build time. */
import { FARTHEST_SAVED, type Stars, type StarDetails } from "./stars";
import {
  fitsPoorly,
  galaxyClassification,
  MEASURED_WELL,
  parallaxStrength,
} from "./stellar-distance";

export function compareStars(
  stars: Pick<Stars, "nearest" | "farthest" | "magnitude">,
  details: StarDetails[],
) {
  const measured = details.flatMap((star, i) =>
    parallaxStrength(star) >= MEASURED_WELL &&
    star.ruwe !== undefined &&
    !fitsPoorly(star) &&
    !galaxyClassification(star) &&
    star.variable !== "AGN" &&
    stars.nearest[i] > 0 &&
    stars.farthest[i] < FARTHEST_SAVED
      ? [i]
      : [],
  );
  if (measured.length < 100) return;

  // Compare opposite ends of the ranges so overlapping estimates never
  // decide which star is nearer.
  measured.sort((a, b) => stars.nearest[a] - stars.nearest[b]);
  const closest = measured[0];
  const nearLimit = stars.nearest[measured[Math.floor(measured.length / 100)]];
  const middle = measured.map((i) => stars.farthest[i]).sort((a, b) => a - b)[
    Math.floor(measured.length / 2)
  ];
  for (const i of measured) {
    if (i === closest && stars.farthest[i] < stars.nearest[measured[1]]) {
      details[i].distinction = "nearest";
    } else if (stars.farthest[i] < nearLimit) {
      details[i].distinction = "near";
    } else if (
      i < 10 &&
      stars.magnitude[i] < stars.magnitude[10] &&
      stars.nearest[i] > middle
    ) {
      details[i].distinction = "bright";
    }
  }
}
