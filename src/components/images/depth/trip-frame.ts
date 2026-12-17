/** Where the trip draws the photograph's frame on the stage, and its name beside it. */
import { ASCENT, DESCENT, boundsOf, type Point } from "@/utils/sky/chart";

// The photograph's outline is drawn at least this many CSS pixels across, as
// the panel enlarges it, so it can be found among the stars.
const SMALLEST_FRAME = 10;
// How far the photograph's name keeps from the frame, as a share of its
// size, matched by eye to the gap on the first panel.
const NAME_GAP = 0.4;

/** The photograph's corners on the stage, enlarged around their middle while the photograph is small. */
export function drawnFrame(photograph: Point[]): Point[] {
  const [cx, cy] = [
    photograph.reduce((sum, [x]) => sum + x, 0) / photograph.length,
    photograph.reduce((sum, [, y]) => sum + y, 0) / photograph.length,
  ];
  const across = Math.hypot(
    photograph[1][0] - photograph[0][0],
    photograph[1][1] - photograph[0][1],
  );
  const grow = Math.max(1, SMALLEST_FRAME / across);
  return photograph.map(([x, y]) => [
    cx + (x - cx) * grow,
    cy + (y - cy) * grow,
  ]);
}

/**
 * Where the photograph's name `size` high goes beside `frame`, on `side`,
 * across and down, each -1, 0 or 1: the start of its baseline when it's
 * right of the frame, the end when it's left, and the middle when it's
 * centered, as the panel aligns it.
 */
export function nameBesideFrame(
  frame: Point[],
  [across, down]: Point,
  size: number,
): Point {
  const { left, right, top, bottom } = boundsOf(frame);
  const gap = NAME_GAP * size;
  const x =
    across > 0 ? right + gap : across < 0 ? left - gap : (left + right) / 2;
  const y =
    down > 0
      ? bottom + gap + ASCENT * size
      : down < 0
        ? top - gap - DESCENT * size
        : (top + bottom) / 2 + ((ASCENT - DESCENT) / 2) * size;
  return [x, y];
}
