/** Where the trip draws the photograph's frame on the stage. */
import type { Point } from "@/utils/sky/chart";

// The photograph's outline is drawn at least this many CSS pixels across, as
// the panel enlarges it, so it can be found among the stars.
const SMALLEST_FRAME = 10;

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
