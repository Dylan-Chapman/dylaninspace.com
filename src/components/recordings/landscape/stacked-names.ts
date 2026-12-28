/** Stacks names above the landscape so none covers another, nor another's line. */

/** A name over an upright line, in pixels. */
export interface LinedName {
  /** Where its line is. */
  x: number;
  width: number;
  height: number;
}

/** Where a name goes: its left side, and how far it is above the lowest place for one. */
export interface Place {
  left: number;
  lift: number;
}

const GAP = 6;
const EDGE_ROOM = 8;

/**
 * Centers each name over its line, or as near to that as the lines beside it
 * and the view's edges allow. Returns the places in the same order.
 * The rightmost lines are placed first, so the line of a name placed higher
 * comes down to the left of the names under it.
 */
export function stackedNames(names: LinedName[], viewWidth: number): Place[] {
  const places: Place[] = names.map(() => ({ left: 0, lift: 0 }));
  const placed: { left: number; right: number; to: number; from: number }[] =
    [];
  const rightmostFirst = names
    .map((name, i) => ({ ...name, i }))
    .toSorted((a, b) => b.x - a.x || b.i - a.i);
  rightmostFirst.forEach(({ x, width, height, i }, order) => {
    const lineOnLeft = rightmostFirst[order + 1]?.x ?? -Infinity;
    const besideIt = Math.max(x - width / 2, lineOnLeft + GAP);
    const left = Math.max(
      EDGE_ROOM,
      Math.min(besideIt, viewWidth - EDGE_ROOM - width),
    );
    const right = left + width;
    let lift = 0;
    const under = placed
      .filter((other) => left < other.right + GAP && other.left < right + GAP)
      .toSorted((a, b) => a.from - b.from);
    for (const other of under) {
      if (lift + height + GAP > other.from && lift < other.to + GAP) {
        lift = other.to + GAP;
      }
    }
    places[i] = { left, lift };
    placed.push({ left, right, from: lift, to: lift + height });
    placed.push({ left: x, right: x, from: 0, to: lift + height });
  });
  return places;
}
