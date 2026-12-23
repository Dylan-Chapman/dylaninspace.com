/** Holds travel at Earth for a moment, so the photograph as it was taken registers, whichever way the reader goes through. */

// Chosen by eye.
const PAUSE_MS = 500;
// On the way out, scrolling that never lets up for LET_UP_MS is held this long
// instead, about as long as a trackpad goes on scrolling after a flick.
const HELD_OUT_MS = 1200;
const LET_UP_MS = 200;
// Easing covers the last of the way to Earth slowly, so the pause starts
// once the view is within this share of the trip from Earth, when what is
// left of the way is too little to see.
const ARRIVED = 0.002;

export type EarthPause = ReturnType<typeof earthPause>;

/**
 * Keeps travel that comes in from the trip, which is `tripLength` long, or
 * back from among the stars, at Earth until the view has been there for
 * `PAUSE_MS`. On the way out it holds one long scroll for longer, since the
 * trip turns the view and would surprise a reader who only wanted the whole
 * photograph back. Turning around isn't held.
 */
export function earthPause(tripLength: number) {
  let holding: "in" | "out" | undefined;
  let arrivedAt: number | undefined;
  let lastTried = 0;
  return {
    /**
     * How far along travel from `from` toward `to` may go at `now`. A glide
     * is on its way to a place the reader chose, so it only pauses.
     */
    limit(from: number, to: number, now: number, gliding = false) {
      if (from < 0 && to >= 0) {
        holding = "in";
        arrivedAt = undefined;
      } else if (from > 0 && to <= 0) {
        holding = "out";
        arrivedAt = undefined;
      }
      const sameScroll =
        holding === "out" && !gliding && now - lastTried < LET_UP_MS;
      const pause = sameScroll ? HELD_OUT_MS : PAUSE_MS;
      if (arrivedAt !== undefined && now - arrivedAt >= pause)
        holding = undefined;
      if (to < 0) lastTried = now;
      if (holding === "in") return Math.min(to, 0);
      if (holding === "out") return Math.max(to, 0);
      return to;
    },
    /** Starts the pause once the view shows Earth. */
    shown(along: number, now: number) {
      const near = ARRIVED * tripLength;
      const arrived = holding === "out" ? along <= near : along >= -near;
      if (holding && arrivedAt === undefined && arrived) arrivedAt = now;
    },
    /** Ends the pause, for travel straight to a chosen place. */
    end() {
      holding = undefined;
    },
  };
}
