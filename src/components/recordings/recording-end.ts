/** Tells when a recording is at its end, and starts it over from there. */

// Browsers round the time they're given.
const CLOSE_ENOUGH = 0.01;

/**
 * `seconds` is the length the timeline shows. The browser can count the file as
 * slightly longer, so one moved to the timeline's end may not have `ended`.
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

/** Goes back to the start if the recording is at its end. */
export function startOverAtEnd(audio: HTMLAudioElement, seconds: number) {
  if (isAtEnd(audio, seconds)) audio.currentTime = 0;
}

/** Plays from where the recording is, or from the start if it's at its end. */
export function playOrStartOver(audio: HTMLAudioElement, seconds: number) {
  startOverAtEnd(audio, seconds);
  void audio.play();
}
