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
 * How many times as long as the eye gathers light a length of time is,
 * rounded to one figure, since the eye's time is itself a rough figure:
 * "about 300 times", "about 700,000 times", "about a million times".
 * Undefined under ten times.
 */
export function timesAsLongAsTheEye(seconds: number) {
  const times = seconds / EYE_SECONDS;
  if (times < 10) return undefined;
  const step = 10 ** Math.floor(Math.log10(times));
  const rounded = Math.round(times / step) * step;
  if (rounded < 1e6) return `about ${countInWords(rounded)} times`;
  const millions = rounded / 1e6;
  return `about ${millions === 1 ? "a" : countInWords(millions)} million times`;
}

/**
 * How the total exposure compares with the eye, said under it for a
 * reader who wonders why the photograph shows so much more than they could
 * see. Undefined when it's less than ten times as long.
 */
export function comparedWithTheEye(seconds: number) {
  const times = timesAsLongAsTheEye(seconds);
  return (
    times &&
    `That’s ${times} longer than the tenth of a second over which your eye normally gathers light.`
  );
}
