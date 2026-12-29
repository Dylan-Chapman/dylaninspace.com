/** Turns the landscape smoothly to where the reader looks at it from. */
import type { Angles } from "./camera";

const ARRIVED = 0.001;

export const mix = (from: number, to: number, share: number) =>
  from + (to - from) * share;

/** The share of the way left to go in some time, so a glide takes as long on a screen that redraws more often. */
export const glideShare = (elapsed: number, glideTime: number) =>
  1 - Math.exp(-elapsed / glideTime);

/** The angles after going a share of the way from one view to another. Once there, returns `to` itself. */
export function glided(from: Angles, to: Angles, share: number): Angles {
  const next = {
    turn: mix(from.turn, to.turn, share),
    tilt: mix(from.tilt, to.tilt, share),
  };
  const left = Math.abs(to.turn - next.turn) + Math.abs(to.tilt - next.tilt);
  return left > ARRIVED ? next : to;
}
