/** How far a point of light spreads on a photograph around its place on the sky. */
import { degreesPerPixel, type PlateSolve } from "../../src/utils/stars.ts";

// About two pixels of the Pinwheel's photograph.
const DOT_ARCSECONDS = 5.6;
// Rounding to whole pixels can move the brightest one this far.
const FEWEST_PIXELS = 1.5;

/** How far from its place a point of light can be on the photograph, in pixels. */
export const dotRadius = (solve: PlateSolve) =>
  Math.max(FEWEST_PIXELS, DOT_ARCSECONDS / (degreesPerPixel(solve) * 3600));
