/** Whether the reader gets the trip in from the ground where an image has one. */

/**
 * The trip is all motion, so a reader who prefers less gets the still chart
 * alone. The page's CSS hides the second panel under the same condition, so
 * the two have to agree.
 */
export const offersTrip = () =>
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
