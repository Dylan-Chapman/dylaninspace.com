/** Says whether a recording has reached its end, by playing to it or by being moved there. */

// Browsers round the time they're given.
const CLOSE_ENOUGH = 0.01;

/**
 * `seconds` is the length the timeline shows. The browser can count the audio
 * file as slightly longer, and then doesn't say it has ended when a paused one
 * is moved as far as the timeline goes.
 */
export function isAtEnd(
  audio: Pick<
    HTMLAudioElement,
    "ended" | "paused" | "currentTime" | "duration"
  >,
  seconds: number,
) {
  // The browser doesn't know the length until the file starts to load.
  const end = Math.min(seconds, audio.duration || Infinity);
  return (
    audio.ended || (audio.paused && audio.currentTime >= end - CLOSE_ENOUGH)
  );
}
