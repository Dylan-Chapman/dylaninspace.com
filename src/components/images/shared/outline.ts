/** An outline around an object on the stage, as an ellipse: the ring drawn around it, pointing inside it, and drawing it. */
import { ringRadius } from "@/utils/object-labels";
import type { ObjectInView } from "@/utils/other-objects";

/**
 * An ellipse on the stage: its middle, its half-extents along and across its
 * longest extent, in pixels, and how far that extent is turned clockwise from
 * the stage's x axis, in radians.
 */
export interface Outline {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rotation: number;
}

/** An outline on the photograph, turned by degrees, with its turn in radians. */
export const inRadians = (outline: ObjectInView["outline"]): Outline => ({
  ...outline,
  rotation: (outline.rotation * Math.PI) / 180,
});

/** A point relative to an outline's middle, turned to line up with its axes. */
function alongAxes({ x, y, rotation }: Outline, point: number[]) {
  const [dx, dy] = [point[0] - x, point[1] - y];
  const [cos, sin] = [Math.cos(rotation), Math.sin(rotation)];
  return [dx * cos + dy * sin, -dx * sin + dy * cos];
}

/** Whether a point is inside an outline, or within `reach` pixels of it. */
export function isInside(outline: Outline, point: number[], reach = 0) {
  const [u, v] = alongAxes(outline, point);
  return (u / (outline.rx + reach)) ** 2 + (v / (outline.ry + reach)) ** 2 <= 1;
}

/**
 * The ring drawn around an object, with its middle at `x` and `y` on the
 * stage, where the photograph is shown `scale` times its own size.
 */
export function ringAround(
  outline: ObjectInView["outline"],
  { x, y }: { x: number; y: number },
  scale: number,
): Outline {
  const { rx, ry, rotation } = inRadians(outline);
  return {
    x,
    y,
    rx: ringRadius(rx * scale),
    ry: ringRadius(ry * scale),
    rotation,
  };
}

// As the radius of a circle as large, in shares of the stage's shorter side.
// Set by eye so that with the whole Flaming Star in view, IC 417 and NGC 1931
// can be pointed at and the larger clouds can't.
const LARGEST_TO_POINT_INSIDE = 0.07;

/**
 * Whether a ring is small enough on the `stage` to be pointed at anywhere
 * inside it, like a button. A larger one covers so much of the view that
 * pointing inside it is looking around, so it's chosen by its name instead,
 * and its name always shows.
 */
export const canPointInside = (
  { rx, ry }: Outline,
  stage: { clientWidth: number; clientHeight: number },
) =>
  Math.sqrt(rx * ry) <=
  Math.min(stage.clientWidth, stage.clientHeight) * LARGEST_TO_POINT_INSIDE;

/**
 * Which outline holds a point, or comes within `reach` pixels of it, or -1.
 * Where outlines overlap, the smallest is found, as it would be hard to point
 * at otherwise. An outline too large on the `stage` to point inside can't be
 * found by pointing inside it, and one left out as undefined can't be found.
 */
export function smallestAt(
  outlines: (Outline | undefined)[],
  point: number[],
  reach: number,
  stage: { clientWidth: number; clientHeight: number },
) {
  let found = -1;
  let smallest = Infinity;
  outlines.forEach((outline, i) => {
    if (
      !outline ||
      !canPointInside(outline, stage) ||
      !isInside(outline, point, reach)
    )
      return;
    const area = outline.rx * outline.ry;
    if (area < smallest) [found, smallest] = [i, area];
  });
  return found;
}

/** How far the outline's edge is from its middle toward a direction on the stage, in radians clockwise from the x axis. */
export function radiusToward({ rx, ry, rotation }: Outline, direction: number) {
  const t = direction - rotation;
  return (rx * ry) / Math.hypot(ry * Math.cos(t), rx * Math.sin(t));
}

/** The outline as an SVG path, moved by `dx` and `dy` pixels. */
export function outlinePath(
  { x, y, rx, ry, rotation }: Outline,
  dx = 0,
  dy = 0,
) {
  const [cos, sin] = [Math.cos(rotation), Math.sin(rotation)];
  const [ax, ay] = [x + dx - rx * cos, y + dy - rx * sin];
  const degrees = (rotation * 180) / Math.PI;
  return (
    `M${ax} ${ay}` +
    `a${rx} ${ry} ${degrees} 1 0 ${2 * rx * cos} ${2 * rx * sin}` +
    `a${rx} ${ry} ${degrees} 1 0 ${-2 * rx * cos} ${-2 * rx * sin}`
  );
}
