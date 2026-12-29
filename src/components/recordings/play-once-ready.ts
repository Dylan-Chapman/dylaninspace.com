/** Starts a recording's sound together with its landscape, when the landscape isn't drawn yet. */
import { startOverAtEnd } from "./recording-end";

/** Long enough for most connections, and short enough that the reader doesn't wonder whether their tap worked. */
export const LONGEST_WAIT_MS = 1500;

/**
 * Plays once `ready` is over, or after the longest wait, unless the reader
 * starts it first. Call it within the reader's tap. `refused` is told if the
 * browser won't play it.
 */
export function playOnceReady(
  audio: HTMLAudioElement,
  seconds: number,
  ready: Promise<unknown>,
  refused: () => void,
) {
  let waiting = true;
  function stopWaiting() {
    waiting = false;
    audio.removeEventListener("play", stopIfPlaying);
  }
  // The brief start below is reported too, but only once it's paused again, so
  // it doesn't count.
  function stopIfPlaying() {
    if (!audio.paused) stopWaiting();
  }
  audio.addEventListener("play", stopIfPlaying);

  startOverAtEnd(audio, seconds);
  // Safari lets sound start after a tap is over only if it was already started
  // within one, so it starts here and is paused before anything is heard.
  audio.play().catch(() => {});
  audio.pause();

  const longestWait = new Promise((over) => setTimeout(over, LONGEST_WAIT_MS));
  void Promise.race([ready, longestWait]).then(() => {
    if (!waiting) return;
    stopWaiting();
    audio.play().catch(refused);
  });
  return { isWaiting: () => waiting, callOff: stopWaiting };
}
