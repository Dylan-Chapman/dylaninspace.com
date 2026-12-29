/** Finds which stretch of a recording the landscape shows. */
import { mix } from "./glide";
import { LEAD_SECONDS } from "./rise";

const RUNNING_SPAN = 9;

/**
 * The time at the front edge and how many seconds reach back from there, as
 * `running` goes from 0, the whole recording, to 1, the last few seconds played.
 */
export function timeShown(playing: number, seconds: number, running: number) {
  const closest = Math.min(RUNNING_SPAN, seconds);
  const span = seconds * (closest / seconds) ** running;
  // The edge moves in step with the span. Otherwise a long recording rushes
  // past on the way to the time being played.
  const closedIn =
    seconds > closest ? (seconds - span) / (seconds - closest) : running;
  return { edge: mix(seconds, playing + LEAD_SECONDS, closedIn), span };
}
