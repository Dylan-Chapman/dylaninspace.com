/** Eases a value toward where it's wanted, so it slows as it nears and arrives without a jump. */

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
