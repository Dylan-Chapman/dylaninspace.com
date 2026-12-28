/** Chooses which way the landscape's lines run, and fades from one way to the other. */

// In degrees from the front. The gap between them keeps the lines from
// flickering back and forth when the reader stops turning near one of them.
const ALONG_TIME_PAST = 60;
const ACROSS_AGAIN_BEFORE = 52;
const FADE_MS = 250;

/**
 * Whether the lines should run along time rather than across the frequencies,
 * given which way they run already. Seen nearly end on, a line can't show a
 * ridge, so they follow whichever way runs across the view.
 */
export function runsAlongTime(turn: number, already: boolean) {
  const fromFront = (Math.asin(Math.abs(Math.sin(turn))) * 180) / Math.PI;
  return fromFront > (already ? ACROSS_AGAIN_BEFORE : ALONG_TIME_PAST);
}

/** How far the lines have faded, from 0, across the frequencies, to 1, along time, after some more milliseconds. */
export function fadedToward(alongTime: boolean, from: number, elapsed: number) {
  const step = elapsed / FADE_MS;
  return alongTime ? Math.min(1, from + step) : Math.max(0, from - step);
}
