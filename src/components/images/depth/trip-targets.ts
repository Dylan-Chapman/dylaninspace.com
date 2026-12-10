/** Finds the name, star or lines of the trip's sky under the pointer, as the finder chart on paper does. */
import type { Point } from "@/utils/sky/chart";

/**
 * Something drawn on the stage that highlights a name together with what it
 * names, in CSS pixels: a name's box, a star with the reach around it, or
 * lines with the band along them that finds them.
 */
export type Target = { pair: string } & (
  | { box: { left: number; top: number; right: number; bottom: number } }
  | { star: Point; reach: number }
  | { runs: Point[][]; band: number }
);

const distanceToSegment = ([x, y]: Point, [ax, ay]: Point, [bx, by]: Point) => {
  const [dx, dy] = [bx - ax, by - ay];
  const along =
    dx || dy ? ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy) : 0;
  const t = Math.min(1, Math.max(0, along));
  return Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
};

function isOn(point: Point, target: Target) {
  const [x, y] = point;
  if ("box" in target) {
    const { left, top, right, bottom } = target.box;
    return x >= left && x <= right && y >= top && y <= bottom;
  }
  if ("star" in target)
    return Math.hypot(x - target.star[0], y - target.star[1]) <= target.reach;
  return target.runs.some((run) =>
    run.some(
      (from, i) =>
        i > 0 && distanceToSegment(point, run[i - 1], from) <= target.band / 2,
    ),
  );
}

/**
 * The key of the target under `point`, taking the one drawn last, which is
 * on top, as a pointer on the paper chart does.
 */
export const pairAt = (point: Point, targets: Target[]) =>
  targets.findLast((target) => isOn(point, target))?.pair;
