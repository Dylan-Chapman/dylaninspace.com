/** Checking the plate solve by finding stars on the photograph where it puts them. */

/** A grayscale photograph, one byte to a pixel, row by row from the top. */
export interface GrayImage {
  data: ArrayLike<number>;
  info: { width: number; height: number };
}

// The check looks only at stars in this range of magnitudes: brighter ones are
// saturated and spread out, and fainter ones are lost in the nebula.
export const CHECKED_MAGNITUDES = { brightest: 11, faintest: 13.5 };

/** A star found within this many pixels of where the plate solve puts it counts as close. */
export const CLOSE_PIXELS = 2;

const BOX_RADIUS = 4;

export interface PlateSolveCheck {
  /** How many stars in CHECKED_MAGNITUDES fall on the photograph. */
  looked: number;
  /** How many of those stand out clearly enough to be measured. */
  measured: number;
  /** How many of those are found within CLOSE_PIXELS of where the plate solve puts them. */
  close: number;
  /** Half of those measured are found within this many pixels. */
  median: number | undefined;
}

/**
 * Measures where the light is centered in a small box around where the plate
 * solve puts each star in CHECKED_MAGNITUDES.
 */
export function checkPlateSolve(
  { data, info }: GrayImage,
  stars: { x: number; y: number; magnitude: number }[],
): PlateSolveCheck {
  const offsets: number[] = [];
  let looked = 0;
  for (const star of stars) {
    if (
      star.magnitude < CHECKED_MAGNITUDES.brightest ||
      star.magnitude > CHECKED_MAGNITUDES.faintest
    )
      continue;
    const cx = Math.round(star.x - 0.5);
    const cy = Math.round(star.y - 0.5);
    if (
      cx < BOX_RADIUS ||
      cy < BOX_RADIUS ||
      cx >= info.width - BOX_RADIUS ||
      cy >= info.height - BOX_RADIUS
    )
      continue;
    looked++;
    const at = (dx: number, dy: number) =>
      data[(cy + dy) * info.width + cx + dx];
    let background = 255;
    let peak = 0;
    for (let dy = -BOX_RADIUS; dy <= BOX_RADIUS; dy++) {
      for (let dx = -BOX_RADIUS; dx <= BOX_RADIUS; dx++) {
        background = Math.min(background, at(dx, dy));
        peak = Math.max(peak, at(dx, dy));
      }
    }
    // A star too faint to stand out from the nebula around it can't be
    // measured, so it doesn't count for or against the plate solve.
    if (peak - background < 60) continue;
    let total = 0;
    let sumX = 0;
    let sumY = 0;
    for (let dy = -BOX_RADIUS; dy <= BOX_RADIUS; dy++) {
      for (let dx = -BOX_RADIUS; dx <= BOX_RADIUS; dx++) {
        const light = at(dx, dy) - background;
        total += light;
        sumX += light * (cx + dx + 0.5);
        sumY += light * (cy + dy + 0.5);
      }
    }
    offsets.push(Math.hypot(sumX / total - star.x, sumY / total - star.y));
  }
  offsets.sort((a, b) => a - b);
  return {
    looked,
    measured: offsets.length,
    close: offsets.filter((offset) => offset < CLOSE_PIXELS).length,
    median: offsets[offsets.length >> 1],
  };
}
