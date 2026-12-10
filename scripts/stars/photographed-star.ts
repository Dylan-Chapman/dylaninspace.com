/** Measuring how the photograph shows a star, so the 3D view can draw Gaia's stars to match. */
import { STRETCH, type PhotographedStar } from "../../src/utils/stars.ts";

/** A photograph in RGB, three bytes to a pixel, row by row from the top. */
export interface RgbImage {
  data: ArrayLike<number>;
  info: { width: number; height: number };
}

// Stars around magnitude 13 stand out on most photographs without filling
// their middles with white, so their light can be measured.
const MEASURED_MAGNITUDE = 13;
const MEASURED_SPAN = 0.5;
// On a photograph stretched so hard that more than this share of those stars
// have a white middle, their brightest light is cut off, so stars a magnitude
// fainter are measured instead, and so on, at most MOST_FAINTER magnitudes
// or until too few fainter stars stand clear of others.
// The Pinwheel's photograph whitens 83% of them, the Rosette's 1%.
const MOST_WHITE = 0.05;
const MOST_FAINTER = 4;
// A pixel at least this bright in any color counts as white.
const WHITE = 250;
// How far from a star its light is summed, in pixels. A star with another
// star within twice this, no more than two magnitudes fainter, is skipped.
const RADIUS = 8;
const NEIGHBOR_MAGNITUDES = 2;
// Fewer stars than this measured can't be trusted to describe the photograph.
const FEWEST_MEASURED = 20;

const BRIGHTER_PER_MAGNITUDE = 10 ** (0.4 * STRETCH);

/**
 * How a star of magnitude 13 looks on the photograph, from the median of the
 * stars around that magnitude, or nothing if too few of them could be
 * measured. A star's light is what the photograph adds to the starless one.
 * When those stars' middles are white, fainter stars are measured and their
 * light scaled up as the 3D view scales it, and `magnitude` says which.
 * `clipped` says the stars measured still have white middles, when no
 * fainter ones could be measured.
 */
export function measurePhotographedStar(
  photograph: RgbImage,
  starless: RgbImage,
  stars: { x: number; y: number; magnitude: number }[],
):
  | { photographed: PhotographedStar; magnitude: number; clipped: boolean }
  | undefined {
  let found;
  for (let fainter = 0; fainter <= MOST_FAINTER; fainter++) {
    const magnitude = MEASURED_MAGNITUDE + fainter;
    const measured = measureStarsNear(magnitude, photograph, starless, stars);
    if (!measured) break;
    found = { ...measured, fainter, magnitude };
    if (measured.white <= MOST_WHITE) break;
  }
  if (!found) return undefined;
  const { peak, spread, fainter, magnitude, white } = found;
  const scaledPeak = peak * BRIGHTER_PER_MAGNITUDE ** fainter;
  return {
    photographed: { peak: scaledPeak, spread },
    magnitude,
    clipped: white > MOST_WHITE,
  };
}

// The median peak and spread of the stars within MEASURED_SPAN of
// `magnitude` that stand clear of others, and the share with a white middle.
function measureStarsNear(
  magnitude: number,
  photograph: RgbImage,
  starless: RgbImage,
  stars: { x: number; y: number; magnitude: number }[],
) {
  const { width, height } = photograph.info;
  const brightest = magnitude - MEASURED_SPAN;
  const faintest = magnitude + MEASURED_SPAN;
  const neighbors = stars.filter(
    (star) => star.magnitude < faintest + NEIGHBOR_MAGNITUDES,
  );
  const peaks: number[] = [];
  const lights: number[] = [];
  let white = 0;
  for (const star of stars) {
    if (star.magnitude < brightest || star.magnitude > faintest) continue;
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
    let whiteMiddle = false;
    for (let dy = -RADIUS; dy <= RADIUS; dy++) {
      for (let dx = -RADIUS; dx <= RADIUS; dx++) {
        if (dx * dx + dy * dy > RADIUS * RADIUS) continue;
        const at = ((cy + dy) * width + cx + dx) * 3;
        const added = lightAdded(photograph.data, starless.data, at);
        peak = Math.max(peak, added);
        light += added;
        if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1)
          whiteMiddle ||= whitened(photograph.data, starless.data, at);
      }
    }
    peaks.push(peak);
    lights.push(light);
    if (whiteMiddle) white++;
  }
  if (peaks.length < FEWEST_MEASURED) return undefined;
  const peak = median(peaks);
  return {
    peak,
    spread: median(lights) / peak,
    white: white / peaks.length,
  };
}

// Whether the star turns the pixel white in some color, where the starless
// photograph isn't already white there, as in a galaxy's bright middle.
const whitened = (
  photograph: ArrayLike<number>,
  starless: ArrayLike<number>,
  at: number,
) =>
  [0, 1, 2].some(
    (channel) =>
      photograph[at + channel] >= WHITE && starless[at + channel] < WHITE,
  );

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
    // Over white in the starless photograph, a star can add nothing.
    if (behind === 255) continue;
    const filled = (photograph[at + channel] - behind) / (255 - behind);
    light -= Math.log(1 - Math.min(Math.max(filled, 0), 0.999));
  }
  return light / 3;
}

function median(values: number[]) {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}
