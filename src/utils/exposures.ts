/**
 * Exposures for an astrophotography image, written the way they're usually
 * noted down: how many frames, times how long each one was, such as "33x10m"
 * or "44x90s".
 */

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
