/** Eases a value toward where it's wanted, so it slows as it nears and arrives without a jump. */

/** Goes smoothly from 0 to 1 as `value` goes from `from` to `to`, starting and ending gently. */
export const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/**
 * Moves `shown` toward `wanted` by the share of the gap that `ms` gives
 * `elapsed` milliseconds. Easing alone never quite arrives, so once the gap
 * is smaller than `near`, it goes on at the pace it had there until it does.
 */
export function easedToward(
  shown: number,
  wanted: number,
  elapsed: number,
  ms: number,
  near: number,
) {
  const gap = wanted - shown;
  const move = Math.max(Math.abs(gap), near) * (1 - Math.exp(-elapsed / ms));
  return Math.abs(gap) <= move ? wanted : shown + Math.sign(gap) * move;
}
