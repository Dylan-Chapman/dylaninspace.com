/** When the 3D view's names hold their places: while the view moves, and for a moment after. */

type Point = { x: number; y: number };

/**
 * Whether anything in both `before` and `after` moved at least `px` pixels
 * between them. Something in only one of them doesn't count, so a name that
 * appears as it's pointed at doesn't count as the view moving.
 */
export function movedApart<K>(
  before: Map<K, Point>,
  after: Map<K, Point>,
  px: number,
) {
  for (const [key, { x, y }] of after) {
    const was = before.get(key);
    if (was && Math.hypot(x - was.x, y - was.y) >= px) return true;
  }
  return false;
}

/**
 * Decides, frame by frame, how many more milliseconds names hold their
 * places: from a frame where the view moved until `ms` milliseconds pass
 * without one, however many still frames come in between.
 */
export function namesRest(ms: number) {
  let movedAt = -Infinity;
  return (moved: boolean, now: number) => {
    if (moved) movedAt = now;
    return Math.max(0, movedAt + ms - now);
  };
}
