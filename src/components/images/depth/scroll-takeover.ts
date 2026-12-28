/** Tells scrolling meant to take over from a flight from a stray turn of the wheel. */

// About one turn of a mouse wheel, in pixels.
const ONE_TURN_PX = 120;
// Scrolling this many milliseconds after the last is counted on its own.
const FORGOTTEN_MS = 800;
// A trackpad goes on scrolling after the fingers lift, with less than this
// many milliseconds between its events.
const SAME_SCROLL_MS = 150;

export function scrollTakeover() {
  let last = -Infinity;
  let scrolled = 0;
  // Whether the last scrolling came during a flight, and whether it began
  // before the flight did.
  let duringFlight = false;
  let leftOver = false;

  /** Whether scrolling by some pixels at a time, in milliseconds, moves the reader. It always does without a flight. */
  return (pixels: number, time: number, flying: boolean) => {
    const since = time - last;
    last = time;
    if (since > SAME_SCROLL_MS) leftOver = false;
    else if (flying && !duringFlight) leftOver = true;
    if (!flying || !duringFlight || since > FORGOTTEN_MS) scrolled = 0;
    duringFlight = flying;
    if (!flying) return true;
    if (leftOver) return false;
    const before = scrolled;
    scrolled += Math.abs(pixels);
    return before > 0 && scrolled > ONE_TURN_PX;
  };
}
