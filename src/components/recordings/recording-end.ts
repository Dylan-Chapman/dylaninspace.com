/** Says whether a recording has reached its end, by playing to it or by being moved there, and plays it from the start again if so. */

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

/** Plays from where the recording is, or from the start if it's at its end. */
export function playOrStartOver(audio: HTMLAudioElement, seconds: number) {
  if (isAtEnd(audio, seconds)) audio.currentTime = 0;
  void audio.play();
}
