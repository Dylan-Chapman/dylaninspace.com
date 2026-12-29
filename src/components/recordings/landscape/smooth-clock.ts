/** Follows the time being heard smoothly. A browser's own count of it stands still in some frames and moves twice as far in the next. */

const CATCHES_UP_MS = 400;
// In seconds. Stops the landscape soon after the sound stops to load.
const FARTHEST_AHEAD = 0.03;
// In seconds. Farther off than this, the reader has moved to another time.
const JUMP = 0.2;

/** Returns how to ask for the time in each frame, given the browser's count in seconds and the frame's own time in milliseconds. */
export function smoothClock() {
  let shown = 0;
  let shownAt = 0;
  let wasPlaying = false;

  return function timeAt(heard: number, now: number, isPlaying: boolean) {
    const elapsed = Math.max(0, now - shownAt);
    shownAt = now;
    const goesOn = isPlaying && wasPlaying;
    wasPlaying = isPlaying;
    const next = shown + elapsed / 1000;
    if (!goesOn || Math.abs(heard - next) > JUMP) return (shown = heard);
    const share = 1 - Math.exp(-elapsed / CATCHES_UP_MS);
    const caughtUp = next + (heard - next) * share;
    return (shown = Math.max(
      shown,
      Math.min(caughtUp, heard + FARTHEST_AHEAD),
    ));
  };
}
