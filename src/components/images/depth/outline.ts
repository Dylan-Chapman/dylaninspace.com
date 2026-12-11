/** An outline around an object on the stage, as an ellipse: pointing inside it, and drawing it. */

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
