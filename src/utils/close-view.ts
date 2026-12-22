/** Which part of a recording its close view shows, as the time at the view's left edge. */

/** Close enough together to see a bird's separate notes. */
const PIXELS_PER_SECOND = 64;
// Leaves more room for what's coming than for what has played.
const LINE_REST = 0.35;
const GLIDE_MS = 120;
// Under two pixels, too small a step to see.
const ARRIVED_SECONDS = 0.03;

/** How far apart to draw seconds. A recording short enough to fit is spread over the whole width. */
export const pixelsPerSecond = (width: number, seconds: number) =>
  Math.max(PIXELS_PER_SECOND, width / seconds);

/** The nearest start that keeps the view inside the recording. */
export const startWithin = (start: number, span: number, seconds: number) =>
  Math.min(Math.max(0, seconds - span), Math.max(0, start));

/** Where the view starts to show a time at the line's resting place. */
export const startFollowing = (time: number, span: number, seconds: number) =>
  startWithin(time - span * LINE_REST, span, seconds);

/** The view's next start on its way to another, fast at first and slowing as it arrives. */
export function glide(start: number, goal: number, elapsedMs: number) {
  const left = (goal - start) * Math.exp(-elapsedMs / GLIDE_MS);
  return Math.abs(left) < ARRIVED_SECONDS ? goal : goal - left;
}
