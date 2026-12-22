/** Stacks names above the landscape so none covers another, nor another's line. */

/** A name beside the top of an upright line, in pixels. */
export interface Flag {
  /** Where its line is. */
  x: number;
  width: number;
  height: number;
  /** Whether the name is to the left of its line rather than the right. */
  leftward: boolean;
}

const GAP = 6;

/**
 * How far above the lowest place for a name each one goes, in the same order.
 * The rightmost lines are placed first, so the line of a name placed higher
 * comes down to the left of the names under it.
 */
export function stackedNames(flags: Flag[]): number[] {
  const lifts = flags.map(() => 0);
  const placed: { left: number; right: number; from: number; to: number }[] =
    [];
  const rightmostFirst = flags
    .map((flag, i) => ({ ...flag, i }))
    .toSorted((a, b) => b.x - a.x || b.i - a.i);
  for (const { x, width, height, leftward, i } of rightmostFirst) {
    const left = leftward ? x - width : x;
    const right = left + width;
    const under = placed
      .filter((other) => left < other.right + GAP && other.left < right + GAP)
      .toSorted((a, b) => a.from - b.from);
    for (const other of under) {
      if (lifts[i] + height + GAP > other.from && lifts[i] < other.to + GAP) {
        lifts[i] = other.to + GAP;
      }
    }
    const to = lifts[i] + height;
    placed.push({ left, right, from: lifts[i], to });
    placed.push({ left: x, right: x, from: 0, to });
  }
  return lifts;
}
