/** How clearly something small shows in a photograph against the sky around it. */

/** A photograph in one channel of brightness, a byte to a pixel, row after row. */
export interface Gray {
  data: Uint8Array;
  width: number;
  height: number;
}

/** How clearly something has to stand out to count as showing in the photograph. */
export const SHOWS = 5;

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
      const away = Math.hypot(col - x, row - y);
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
