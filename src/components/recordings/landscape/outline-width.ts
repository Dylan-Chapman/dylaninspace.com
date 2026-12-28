/** Narrows the outline in smaller views, where the ridges are closer together. */

const WIDEST_VIEW = 1400;
// Matched by eye on a phone, where a wider line fills in the thinnest peaks.
const LEAST_SHARE = 0.7;

/** How wide the outline is in a view this many pixels wide, from its width in a large one. */
export const outlineWidthIn = (viewWidth: number, width: number) =>
  width *
  Math.min(1, Math.max(LEAST_SHARE, Math.sqrt(viewWidth / WIDEST_VIEW)));
