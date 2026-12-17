/** The stretch of a chosen star's dashed line near its ring, as small boxes that names keep clear of. */
import type { Box } from "@/utils/boxes";

type Point = { x: number; y: number };

/**
 * Boxes `half` pixels each way around points every `half` pixels along the
 * line through `points`, kept only between `from` and `to` pixels from the
 * star. Points that aren't on the stage, as NaN, break the line there. Close
 * up, one dash can cross the whole stage, so only the stretch near the star
 * is kept, where a name beside its ring could cover it.
 */
export function lineNearStar(
  points: Point[],
  star: Point,
  { from, to, half }: { from: number; to: number; half: number },
): Box[] {
  const boxes: Box[] = [];
  points.slice(1).forEach((end, i) => {
    const start = points[i];
    const [dx, dy] = [end.x - start.x, end.y - start.y];
    // Only the part of this piece within `to` of the star is walked, since
    // close up a piece can run thousands of pixels past the stage.
    const inside = shareWithin(start, dx, dy, star, to);
    if (!inside) return;
    const length = Math.hypot(dx, dy) * (inside[1] - inside[0]);
    const steps = Math.max(1, Math.ceil(length / half));
    for (let step = 0; step <= steps; step++) {
      const share = inside[0] + ((inside[1] - inside[0]) * step) / steps;
      const [x, y] = [start.x + dx * share, start.y + dy * share];
      if (Math.hypot(x - star.x, y - star.y) < from) continue;
      boxes.push({
        left: x - half,
        right: x + half,
        top: y - half,
        bottom: y + half,
      });
    }
  });
  return boxes;
}

// The shares of the way from `start` along (dx, dy) that lie within `radius`
// of `center`, or undefined when none do.
function shareWithin(
  start: Point,
  dx: number,
  dy: number,
  center: Point,
  radius: number,
): [number, number] | undefined {
  const [fx, fy] = [start.x - center.x, start.y - center.y];
  const a = dx * dx + dy * dy;
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - radius * radius;
  if (!Number.isFinite(a + b + c)) return undefined;
  if (a === 0) return c <= 0 ? [0, 0] : undefined;
  const root = b * b - 4 * a * c;
  if (root < 0) return undefined;
  const [enter, leave] = [
    (-b - Math.sqrt(root)) / (2 * a),
    (-b + Math.sqrt(root)) / (2 * a),
  ];
  const [first, last] = [Math.max(0, enter), Math.min(1, leave)];
  return first <= last ? [first, last] : undefined;
}
