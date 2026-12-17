/** Where the trip draws the photograph's frame on the stage, and its name beside it. */
import { ASCENT, DESCENT, type Point } from "@/utils/sky/chart";

// The photograph's outline is drawn at least this many CSS pixels across, as
// the panel enlarges it, so it can be found among the stars.
const SMALLEST_FRAME = 10;
// How far the photograph's name keeps from the frame, as a share of its
// size, matched by eye to the gap on the first panel.
const NAME_GAP = 0.4;

/** The photograph's corners on the stage, enlarged around their middle while the photograph is small. */
export function drawnFrame(photograph: Point[]): Point[] {
  const [cx, cy] = middleOf(photograph);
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
 * Where the middle of the photograph's baseline goes when its name, `width`
 * by `size`, has its middle `away` from the frame's middle, or further out
 * in the same direction when that's too close to the frame. As `away` and
 * the frame turn, the name moves smoothly around the frame, just clear of
 * its outline.
 */
export function nameBesideFrame(
  frame: Point[],
  away: Point,
  width: number,
  size: number,
): Point {
  const [cx, cy] = middleOf(frame);
  const distance = Math.hypot(...away);
  const [dx, dy] = [away[0] / distance, away[1] / distance];
  const gap = NAME_GAP * size;
  const [halfWidth, halfHeight] = [
    width / 2 + gap,
    ((ASCENT + DESCENT) / 2) * size + gap,
  ];
  // The name is clear of the frame when it's past the frame along every
  // edge's outward direction, and along the name's own sides.
  const edges = frame.map(([x, y], i) => {
    const [nx, ny] = frame[(i + 1) % frame.length];
    const length = Math.hypot(nx - x, ny - y);
    return [(ny - y) / length, (x - nx) / length] as Point;
  });
  const directions: Point[] = [
    ...edges,
    ...edges.map(([x, y]): Point => [-x, -y]),
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  const clear = Math.min(
    ...directions.map(([x, y]) => {
      const along = x * dx + y * dy;
      if (along <= 0) return Infinity;
      const pastFrame = Math.max(
        ...frame.map(([fx, fy]) => x * (fx - cx) + y * (fy - cy)),
      );
      const pastName = Math.abs(x) * halfWidth + Math.abs(y) * halfHeight;
      return (pastFrame + pastName) / along;
    }),
  );
  const reach = Math.max(distance, clear);
  return [cx + reach * dx, cy + reach * dy + ((ASCENT - DESCENT) / 2) * size];
}

const middleOf = (points: Point[]): Point => [
  points.reduce((sum, [x]) => sum + x, 0) / points.length,
  points.reduce((sum, [, y]) => sum + y, 0) / points.length,
];
