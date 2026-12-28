/** Turns even steps into ones that start and end gently. */

// How much of a journey is spent speeding up, and as much slowing down.
const RAMP = 0.25;

/** How far along a journey is after a share of its time: it sets off and arrives gently, and holds a steady pace between. */
export function eased(time: number): number {
  if (time > 0.5) return 1 - eased(1 - time);
  const pace = 1 / (1 - RAMP);
  if (time > RAMP) return pace * (time - RAMP / 2);
  const turn = Math.PI / RAMP;
  return (pace * (time - Math.sin(turn * time) / turn)) / 2;
}

/** Goes smoothly from 0 to 1 as `value` goes from `from` to `to`, starting and ending gently. */
export const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
