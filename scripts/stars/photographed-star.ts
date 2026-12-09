/** Measuring how the photograph shows a star, so the 3D view can draw Gaia's stars to match. */
import type { PhotographedStar } from "../../src/utils/stars.ts";

/** A photograph in RGB, three bytes to a pixel, row by row from the top. */
export interface RgbImage {
  data: ArrayLike<number>;
  info: { width: number; height: number };
}

// Stars around magnitude 13 stand out on most photographs without filling
// their middles with white, so their light can be measured.
export const MEASURED_MAGNITUDES = { brightest: 12.5, faintest: 13.5 };
// How far from a star its light is summed, in pixels. A star with another
// star within twice this, no more than two magnitudes fainter, is skipped.
const RADIUS = 8;
const NEIGHBOR_MAGNITUDES = 2;
// Fewer stars than this measured can't be trusted to describe the photograph.
const FEWEST_MEASURED = 20;

/**
 * How a star of magnitude 13 looks on the photograph, from the median of the
 * stars around that magnitude, or nothing if too few of them could be
 * measured. A star's light is what the photograph adds to the starless one.
 */
export function measurePhotographedStar(
  photograph: RgbImage,
  starless: RgbImage,
  stars: { x: number; y: number; magnitude: number }[],
): PhotographedStar | undefined {
  const { width, height } = photograph.info;
  const neighbors = stars.filter(
    (star) =>
      star.magnitude < MEASURED_MAGNITUDES.faintest + NEIGHBOR_MAGNITUDES,
  );
  const peaks: number[] = [];
  const lights: number[] = [];
  for (const star of stars) {
    if (
      star.magnitude < MEASURED_MAGNITUDES.brightest ||
      star.magnitude > MEASURED_MAGNITUDES.faintest
    )
      continue;
    const cx = Math.round(star.x - 0.5);
    const cy = Math.round(star.y - 0.5);
    if (
      cx < RADIUS ||
      cy < RADIUS ||
      cx >= width - RADIUS ||
      cy >= height - RADIUS
    )
      continue;
    const crowded = neighbors.some(
      (other) =>
        other !== star &&
        other.magnitude < star.magnitude + NEIGHBOR_MAGNITUDES &&
        Math.hypot(other.x - star.x, other.y - star.y) < 2 * RADIUS,
    );
    if (crowded) continue;
    let peak = 0;
    let light = 0;
    for (let dy = -RADIUS; dy <= RADIUS; dy++) {
      for (let dx = -RADIUS; dx <= RADIUS; dx++) {
        if (dx * dx + dy * dy > RADIUS * RADIUS) continue;
        const at = ((cy + dy) * width + cx + dx) * 3;
        const added = lightAdded(photograph.data, starless.data, at);
        peak = Math.max(peak, added);
        light += added;
      }
    }
    peaks.push(peak);
    lights.push(light);
  }
  if (peaks.length < FEWEST_MEASURED) return undefined;
  const peak = median(peaks);
  return { peak, spread: median(lights) / peak };
}

/**
 * The light a pixel of the photograph adds to the starless one, averaged
 * over its colors and counted as the 3D view adds a star's light: each star
 * fills its share of the room left before white, as 1 − e^(−light).
 */
function lightAdded(
  photograph: ArrayLike<number>,
  starless: ArrayLike<number>,
  at: number,
) {
  let light = 0;
  for (let channel = 0; channel < 3; channel++) {
    const behind = starless[at + channel];
    const filled = (photograph[at + channel] - behind) / (256 - behind);
    light -= Math.log(1 - Math.min(Math.max(filled, 0), 0.999));
  }
  return light / 3;
}

function median(values: number[]) {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}
