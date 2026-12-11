/**
 * Exposures for an astrophotography image, written the way they're usually
 * noted down: how many frames, times how long each one was, such as "33x10m"
 * or "44x90s".
 */
import { countInWords } from "@/utils/number-words";

export interface Exposure {
  frames: number;
  /** How long each frame was, in seconds. */
  seconds: number;
}

const EXPOSURE = /^(\d+)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(s|m|min|h)$/i;

/** "33x10m" as 33 frames of 600 seconds. Undefined if it isn't written that way. */
export function parseExposure(text: string): Exposure | undefined {
  const match = text.trim().match(EXPOSURE);
  if (!match) return undefined;
  const [, frames, length, unit] = match;
  const scale = { s: 1, m: 60, min: 60, h: 3600 }[unit.toLowerCase()]!;
  return { frames: Number(frames), seconds: Number(length) * scale };
}

/** How long a set of frames took altogether, in seconds. */
export const totalSeconds = (exposures: Exposure[]) =>
  exposures.reduce((total, { frames, seconds }) => total + frames * seconds, 0);

/**
 * A length of time as hours and minutes, such as "5 h 30 min", or in seconds
 * when it's not a whole number of minutes, such as a 90 s frame.
 */
export function formatDuration(seconds: number) {
  if (seconds < 60 || (seconds < 600 && seconds % 60 !== 0)) {
    return `${seconds} s`;
  }
  const minutes = Math.round(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

// How long the eye gathers light before it sees, roughly. Estimates for a
// dark-adapted eye run from a twentieth to a fifth of a second.
const EYE_SECONDS = 0.1;

/**
 * A length of time in words, rounded to the largest unit it reaches, with
 * "about" when rounding changed it: "45 seconds", "about 20 minutes",
 * "six hours", "about 20 hours".
 */
export function durationInWords(seconds: number) {
  const [count, unit, exact] =
    seconds < 60
      ? [Math.round(seconds), "second", Number.isInteger(seconds)]
      : seconds < 3600
        ? [Math.round(seconds / 60), "minute", seconds % 60 === 0]
        : [Math.round(seconds / 3600), "hour", seconds % 3600 === 0];
  const amount = `${countInWords(count)} ${unit}${count === 1 ? "" : "s"}`;
  return exact ? amount : `about ${amount}`;
}

/**
 * How many times as long as the eye gathers light a length of time is, in
 * words loose enough for a rough estimate: "about 300 times", "thousands
 * of times", "hundreds of thousands of times". Undefined under ten times.
 */
export function timesAsLongAsTheEye(seconds: number) {
  const times = seconds / EYE_SECONDS;
  if (times >= 1e6) return "millions of times";
  if (times >= 1e5) return "hundreds of thousands of times";
  if (times >= 1e4) return "tens of thousands of times";
  if (times >= 1e3) return "thousands of times";
  if (times < 10) return undefined;
  const step = 10 ** Math.floor(Math.log10(times));
  return `about ${countInWords(Math.round(times / step) * step)} times`;
}

/**
 * How long the camera gathered light for a photograph, over how many
 * nights, and how that compares with the eye, for a reader who wonders why
 * the photograph shows so much more than they could see.
 */
export function describeLightGathered(seconds: number, nights: number) {
  const over =
    nights === 0
      ? ""
      : nights === 1
        ? " in one night"
        : ` over ${countInWords(nights)} nights`;
  const gathered = `The camera gathered light for ${durationInWords(seconds)}${over}.`;
  const times = timesAsLongAsTheEye(seconds);
  return times
    ? `${gathered} Your eye gathers light for about a tenth of a second at a time, so that’s ${times} as long.`
    : gathered;
}
