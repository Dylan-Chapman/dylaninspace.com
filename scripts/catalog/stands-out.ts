/** How clearly something small shows in a photograph against the sky around it. */

/** A photograph in one channel of brightness, a byte to a pixel, row after row. */
export interface Gray {
  data: Uint8Array;
  width: number;
  height: number;
}

/** How far the middle of a pixel is from `x`, `y`, where the first pixel's middle is at 0.5, 0.5. */
const fromPixel = (col: number, row: number, x: number, y: number) =>
  Math.hypot(col + 0.5 - x, row + 0.5 - y);

/** How clearly something has to stand out to count as showing in the photograph. */
export const SHOWS = 5;

/** How far a point of light has to rise above the sky, out of 255, to read as more than a trace. */
export const DOT_SHOWS = 50;

const median = (values: number[]) => {
  const sorted = values.toSorted((a, b) => a - b);
  const half = sorted.length >> 1;
  return sorted.length % 2
    ? sorted[half]
    : (sorted[half - 1] + sorted[half]) / 2;
};

/**
 * How much brighter the photograph is within `radius` pixels of `x`, `y`
 * than in a ring of sky around it, in units of how much the middle of that
 * many pixels of plain sky would vary by chance.
 * Middles are used rather than averages, so a star in the ring or on the
 * spot doesn't decide it.
 */
export function standsOut(
  { data, width, height }: Gray,
  x: number,
  y: number,
  radius: number,
) {
  const inner: number[] = [];
  const ring: number[] = [];
  const outer = radius * 3 + 3;
  for (let row = Math.floor(y - outer); row <= Math.ceil(y + outer); row++) {
    for (let col = Math.floor(x - outer); col <= Math.ceil(x + outer); col++) {
      if (row < 0 || row >= height || col < 0 || col >= width) continue;
      const away = fromPixel(col, row, x, y);
      const value = data[row * width + col];
      if (away <= radius) inner.push(value);
      else if (away >= radius * 2 && away <= outer) ring.push(value);
    }
  }
  if (!inner.length || !ring.length) return 0;
  const sky = median(ring);
  // How much plain sky varies from pixel to pixel, at least one step of
  // brightness, since a dark sky can be a single value throughout.
  const grain = Math.max(
    1,
    1.4826 * median(ring.map((value) => Math.abs(value - sky))),
  );
  return (median(inner) - sky) / ((1.25 * grain) / Math.sqrt(inner.length));
}

/**
 * How far the brightest pixel within `radius` pixels of `x`, `y` rises
 * above the sky around it, out of 255, or 0 when something as bright is just
 * past it, since the light there is then a neighboring star's. A star's white
 * middle is one brightness throughout, so as bright counts, not only brighter.
 */
export function dotAboveSky(
  { data, width, height }: Gray,
  x: number,
  y: number,
  radius: number,
) {
  let brightest = 0;
  let nearby = 0;
  const ring: number[] = [];
  const outer = radius * 6;
  for (let row = Math.floor(y - outer); row <= Math.ceil(y + outer); row++) {
    for (let col = Math.floor(x - outer); col <= Math.ceil(x + outer); col++) {
      if (row < 0 || row >= height || col < 0 || col >= width) continue;
      const away = fromPixel(col, row, x, y);
      const value = data[row * width + col];
      if (away <= radius) brightest = Math.max(brightest, value);
      else if (away <= radius * 2) nearby = Math.max(nearby, value);
      else if (away >= radius * 3 && away <= outer) ring.push(value);
    }
  }
  if (!ring.length || nearby >= brightest) return 0;
  return Math.max(0, brightest - median(ring));
}
