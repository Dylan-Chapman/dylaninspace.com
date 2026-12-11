/** Paces a glide along the way: steady, easing in from a stop and out into the next one. */

// How long a glide takes to reach its pace, and to slow from it to a stop,
// in milliseconds. Chosen by eye.
const EASE_IN_MS = 250;
const EASE_OUT_MS = 250;

/**
 * How far a glide moves in one frame, in pinches, given how far it has left
 * to its next stop, its pace in pinches per millisecond, and how long it has
 * been moving since it last stopped, this frame included.
 */
export function glideStep(
  left: number,
  pace: number,
  moving: number,
  elapsed: number,
) {
  const easingIn = pace * Math.min(1, moving / EASE_IN_MS);
  // Slowing at an even rate, so the glide comes to rest exactly at the stop.
  const easingOut = Math.sqrt((2 * pace * Math.abs(left)) / EASE_OUT_MS);
  const step = Math.min(easingIn, easingOut) * elapsed;
  return Math.sign(left) * Math.min(Math.abs(left), step);
}
