/** Where points and boxes in a drawing are against a closed outline, such as a photograph's frame. */
import { type Box } from "@/utils/boxes";
import type { Point } from "@/utils/sky/chart";

/** Whether a point is inside a closed outline, already placed in a drawing. */
export function isInside([x, y]: Point, outline: Point[]) {
  // Counts the outline's sides that a line from the point straight to the
  // right crosses: an odd number means the point is inside.
  let inside = false;
  outline.forEach(([x0, y0], i) => {
    const [x1, y1] = outline[(i + 1) % outline.length];
    if (y0 > y !== y1 > y && x < x0 + ((y - y0) * (x1 - x0)) / (y1 - y0))
      inside = !inside;
  });
  return inside;
}

// Points across and down a box, enough for a name's share to change in
// small steps as it moves under an outline.
const ACROSS = 8;
const DOWN = 3;

/** How much of `box` is inside `outline`, from 0 to 1, sampled on a grid across the box. */
export function shareInside(
  { left, right, top, bottom }: Box,
  outline: Point[],
) {
  let inside = 0;
  for (let i = 0; i < ACROSS; i++)
    for (let j = 0; j < DOWN; j++) {
      const point: Point = [
        left + ((i + 0.5) / ACROSS) * (right - left),
        top + ((j + 0.5) / DOWN) * (bottom - top),
      ];
      if (isInside(point, outline)) inside++;
    }
  return inside / (ACROSS * DOWN);
}
