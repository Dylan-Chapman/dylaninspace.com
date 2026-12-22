/** Moves the landscape smoothly to where the reader looks at it from. */
import type { Angles } from "./camera";

export interface Pose {
  angles: Angles;
  /** From 0, the whole recording, to 1, the last few seconds played. */
  running: number;
}

const ARRIVED = 0.001;

export const mix = (from: number, to: number, share: number) =>
  from + (to - from) * share;

/** The share of the way left to go in some time, so a glide takes as long on a screen that redraws more often. */
export const glideShare = (elapsed: number, glideTime: number) =>
  1 - Math.exp(-elapsed / glideTime);

/** The pose after going a share of the way to another, which it returns itself once there. */
export function glided(from: Pose, to: Pose, share: number): Pose {
  const next = {
    angles: {
      turn: mix(from.angles.turn, to.angles.turn, share),
      tilt: mix(from.angles.tilt, to.angles.tilt, share),
    },
    running: mix(from.running, to.running, share),
  };
  const left =
    Math.abs(to.running - next.running) +
    Math.abs(to.angles.turn - next.angles.turn) +
    Math.abs(to.angles.tilt - next.angles.tilt);
  return left > ARRIVED ? next : to;
}
