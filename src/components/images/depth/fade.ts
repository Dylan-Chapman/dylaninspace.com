/** Paces the fade from the photograph's own stars to the drawn ones over time, so it never snaps. */

// How long the whole fade takes, in milliseconds, chosen by eye: long enough
// to see it happen, and over while one turn of the wheel is still gliding.
const FADE_MS = 500;

/**
 * How far faded a frame shows, `elapsed` milliseconds after one that showed
 * `shown`, moving toward `wanted` at a steady pace.
 */
export function fadedToward(shown: number, wanted: number, elapsed: number) {
  const most = elapsed / FADE_MS;
  return Math.min(shown + most, Math.max(shown - most, wanted));
}
