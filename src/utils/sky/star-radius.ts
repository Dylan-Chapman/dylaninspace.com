/** How large a chart draws a star, by its magnitude. Browser scripts use it too, so it imports nothing. */

/**
 * A star's radius, in a chart's units, by its magnitude, growing by `step`
 * for each magnitude brighter than the faintest shown. Matched by eye to a
 * printed star atlas, kept small so the brightest stars don't outweigh a
 * photograph's frame.
 */
export const starRadius = (magnitude: number, faintest: number, step = 0.3) =>
  Math.round((0.6 + step * Math.max(0, faintest - magnitude)) * 100) / 100;
