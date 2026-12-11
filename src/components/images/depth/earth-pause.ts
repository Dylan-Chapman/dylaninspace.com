/** Holds travel in from the ground at Earth for a moment, so the view from Earth registers before the stars start passing. */

// A starting point to try by eye.
const PAUSE_MS = 500;
// Easing covers the last of the way to Earth slowly, so the pause starts
// once the view is within this share of the trip from Earth, when what is
// left of the way is too little to see.
const ARRIVED = 0.002;

/**
 * Keeps travel that comes in from the trip, which is `tripLength` long, at
 * Earth until the view has been there for `PAUSE_MS`. Travel back out onto
 * the trip isn't held.
 */
export function earthPause(tripLength: number) {
  let holding = false;
  let arrivedAt: number | undefined;
  return {
    /** How far along travel from `from` toward `to` may go at `now`. */
    limit(from: number, to: number, now: number) {
      if (from < 0 && to >= 0) {
        holding = true;
        arrivedAt = undefined;
      }
      if (holding && arrivedAt !== undefined && now - arrivedAt >= PAUSE_MS) {
        holding = false;
      }
      return holding ? Math.min(to, 0) : to;
    },
    /** Starts the pause once the view shows Earth. */
    shown(along: number, now: number) {
      const arrived = along >= -ARRIVED * tripLength;
      if (holding && arrivedAt === undefined && arrived) arrivedAt = now;
    },
    /** Ends the pause, for travel straight to a chosen place. */
    end() {
      holding = false;
    },
  };
}
