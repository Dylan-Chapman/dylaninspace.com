/**
 * Checking the plate solve by looking for each moderately bright star on the
 * photograph: the middle of the light in a small box around where the plate
 * solve puts it should be close to that spot. The brightest stars are skipped
 * because they're saturated and spread out, and fainter ones because they're
 * lost in the nebula.
 */

/** A grayscale photograph, one byte to a pixel, row by row from the top. */
export interface GrayImage {
  data: ArrayLike<number>;
  info: { width: number; height: number };
}

export interface PlateSolveCheck {
  /** How many stars from magnitude 11 to 13.5 fall on the photograph. */
  looked: number;
  /** How many of those stand out clearly enough to be measured. */
  measured: number;
  /** How many of those are found within 2 pixels of where the plate solve puts them. */
  close: number;
  /** Half of those measured are found within this many pixels. */
  median: number | undefined;
}

const R = 4;

export function checkPlateSolve(
  { data, info }: GrayImage,
  stars: { x: number; y: number; magnitude: number }[],
): PlateSolveCheck {
  const offsets: number[] = [];
  let looked = 0;
  for (const star of stars) {
    if (star.magnitude < 11 || star.magnitude > 13.5) continue;
    const cx = Math.round(star.x - 0.5);
    const cy = Math.round(star.y - 0.5);
    if (cx < R || cy < R || cx >= info.width - R || cy >= info.height - R)
      continue;
    looked++;
    const at = (dx: number, dy: number) =>
      data[(cy + dy) * info.width + cx + dx];
    let background = 255;
    let peak = 0;
    for (let dy = -R; dy <= R; dy++) {
      for (let dx = -R; dx <= R; dx++) {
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
    for (let dy = -R; dy <= R; dy++) {
      for (let dx = -R; dx <= R; dx++) {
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
    close: offsets.filter((offset) => offset < 2).length,
    median: offsets[offsets.length >> 1],
  };
}
