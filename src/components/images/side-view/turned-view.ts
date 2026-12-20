/** Lay out the side view: the photograph's layers along the line from Earth, seen from a little to the side and above. */
import type { DepthScale } from "@/utils/depth-scale";

const RADIANS = Math.PI / 180;

// Turned 35 degrees and looking down 17, the layers stand apart while each
// still faces the reader, and the axis along the bottom climbs only a little
// toward the far end. Judged by eye on the Pinwheel and Auriga.
export const USUAL_TURN = 35;
const RISE = 17 * RADIANS;

/** How far the reader can turn the drawing, in degrees: from straight on, looking down the axis, to nearly edge-on. */
export const TURNS = { least: 0, most: 80 };

// The farthest layer is at least this share of the axis's length wide, so
// the layers of a photograph a few degrees across don't shrink to a sliver.
// They still grow from a point at Earth, but their widths are then out of
// scale with the axis. Judged by eye on the Pinwheel.
const NARROWEST_FAR_LAYER = 0.45;
// When the area has height to spare, the layers grow into it, up to a
// farthest layer as wide as the axis is long.
const WIDEST_FAR_LAYER = 1;

/** Where a pixel of the photograph on the layer `at` falls in the drawing. */
export type Point = (x: number, y: number, at: number) => [number, number];

/** An outline on the photograph, in its pixels: its middle, its half-extents along and across its longest side, and how far that side is turned clockwise, in degrees. */
export interface Outline {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rotation: number;
}

interface Area {
  width: number;
  height: number;
  /** Room kept clear inside each edge, for the axis's marks and the names. */
  padding: { top: number; right: number; bottom: number; left: number };
}

/**
 * Where the pixels of a photograph `width` by `height` fall in a drawing
 * `area`, on a layer `at` a share of the way along the axis, seen `turn`
 * degrees to the side. The layers grow from a point at Earth, as the view
 * from Earth does, so each pixel stays on a straight line from Earth. On an
 * even axis a layer is as wide as the photograph's `angle` in radians spans
 * at its distance, unless that's too narrow to see.
 *
 * The drawing turns around the middle of the axis, and it's sized so that
 * every turn the reader can choose fits inside the area's padding, so it
 * keeps its size as it turns. Each turn is centered on its own height, which
 * changes less than the drawing rises and falls as it turns, so the drawing
 * can be drawn larger.
 */
export function turnedView({
  width,
  height,
  angle,
  kind,
  area,
  turn = USUAL_TURN,
}: {
  width: number;
  height: number;
  angle: number;
  kind: DepthScale["kind"];
  area: Area;
  turn?: number;
}) {
  // Where a point is seen from `degrees` to the side, from the middle of the
  // axis, before the drawing is scaled to fit, with the farthest layer
  // `farthest` of the axis's length wide.
  const seenFrom = (degrees: number, farthest: number) => {
    const side = degrees * RADIANS;
    const turned = (x: number, y: number, at: number): [number, number] => {
      const u = ((x - width / 2) / width) * at * farthest;
      const v = ((y - height / 2) / width) * at * farthest;
      const ahead = -u * Math.sin(side) + at * Math.cos(side);
      return [
        u * Math.cos(side) + at * Math.sin(side),
        v * Math.cos(RISE) - ahead * Math.sin(RISE),
      ];
    };
    const [middleX, middleY] = turned(width / 2, height / 2, 0.5);
    return (x: number, y: number, at: number): [number, number] => {
      const [tx, ty] = turned(x, y, at);
      return [tx - middleX, ty - middleY];
    };
  };

  const corners = [0, 1].flatMap((at) =>
    [
      [0, 0, at],
      [width, 0, at],
      [0, height, at],
      [width, height, at],
    ].map(([x, y, at]) => ({ x, y, at })),
  );
  const { padding } = area;
  const roomX = area.width - padding.left - padding.right;
  const roomY = area.height - padding.top - padding.bottom;
  const heightAt = (degrees: number, farthest: number) => {
    const seen = seenFrom(degrees, farthest);
    const ys = corners.map(({ x, y, at }) => seen(x, y, at)[1]);
    return { top: Math.min(...ys), bottom: Math.max(...ys) };
  };
  const sweep = (farthest: number) => {
    const swept = { left: 0, right: 0 };
    let spanY = 0;
    for (let degrees = TURNS.least; degrees <= TURNS.most; degrees++) {
      const seen = seenFrom(degrees, farthest);
      for (const { x, y, at } of corners) {
        const [cx] = seen(x, y, at);
        swept.left = Math.min(swept.left, cx);
        swept.right = Math.max(swept.right, cx);
      }
      const { top, bottom } = heightAt(degrees, farthest);
      spanY = Math.max(spanY, bottom - top);
    }
    const spanX = swept.right - swept.left;
    return { swept, spanX, spanY, fitsWidth: roomX / spanX <= roomY / spanY };
  };
  // The widest farthest layer at which the drawing still fills the area's
  // width rather than its height, so spare height goes to larger layers.
  let farthest = Math.max(kind === "even" ? angle : 0, NARROWEST_FAR_LAYER);
  if (farthest < WIDEST_FAR_LAYER && sweep(farthest).fitsWidth) {
    let wider = WIDEST_FAR_LAYER;
    if (!sweep(wider).fitsWidth)
      for (let step = 0; step < 12; step++) {
        const between = (farthest + wider) / 2;
        if (sweep(between).fitsWidth) farthest = between;
        else wider = between;
      }
    else farthest = wider;
  }
  const { swept, spanX, spanY } = sweep(farthest);
  const scale = Math.min(roomX / spanX, roomY / spanY);
  const middleX =
    padding.left + (roomX - spanX * scale) / 2 - swept.left * scale;
  const shown = Math.min(Math.max(turn, TURNS.least), TURNS.most);
  const { top, bottom } = heightAt(shown, farthest);
  const middleY = padding.top + (roomY - (top + bottom) * scale) / 2;

  const seen = seenFrom(shown, farthest);
  const point: Point = (x, y, at) => {
    const [sx, sy] = seen(x, y, at);
    return [middleX + sx * scale, middleY + sy * scale];
  };
  /** An SVG transform that draws the photograph, in its pixels, on the layer `at`. */
  const layer = (at: number) => {
    const [ex, fy] = point(0, 0, at);
    const [ax, by] = point(1, 0, at);
    const [cx, dy] = point(0, 1, at);
    return `matrix(${ax - ex} ${by - fy} ${cx - ex} ${dy - fy} ${ex} ${fy})`;
  };
  /** How many of the drawing's units one of the photograph's pixels spans on the layer `at`. */
  const sizeOn = (at: number) => {
    const [x0, y0] = point(0, 0, at);
    const [x1, y1] = point(1, 0, at);
    return Math.hypot(x1 - x0, y1 - y0);
  };
  /** How tall the area needs to be to hold every turn, which can be less than it is. */
  const heightUsed = padding.top + padding.bottom + spanY * scale;
  return { point, layer, sizeOn, heightUsed };
}

/**
 * Where an outline on the photograph falls in the drawing on the layer `at`,
 * as an outline of the drawing's own.
 */
export function ellipseOnLayer(
  { x, y, rx, ry, rotation }: Outline,
  at: number,
  point: Point,
): Outline {
  const turn = (rotation * Math.PI) / 180;
  const [cx, cy] = point(x, y, at);
  const toward = (dx: number, dy: number) => {
    const [px, py] = point(x + dx, y + dy, at);
    return [px - cx, py - cy];
  };
  // The layer is drawn flat, so the outline's axes become two half-extents
  // of the ellipse that aren't square to each other. Turning both by the same
  // amount, `t`, squares them up into its axes.
  const p = toward(rx * Math.cos(turn), rx * Math.sin(turn));
  const q = toward(-ry * Math.sin(turn), ry * Math.cos(turn));
  const t =
    Math.atan2(
      2 * (p[0] * q[0] + p[1] * q[1]),
      p[0] ** 2 + p[1] ** 2 - q[0] ** 2 - q[1] ** 2,
    ) / 2;
  const along = [0, 1].map((i) => p[i] * Math.cos(t) + q[i] * Math.sin(t));
  const across = [0, 1].map((i) => -p[i] * Math.sin(t) + q[i] * Math.cos(t));
  return {
    x: cx,
    y: cy,
    rx: Math.hypot(along[0], along[1]),
    ry: Math.hypot(across[0], across[1]),
    rotation: (Math.atan2(along[1], along[0]) * 180) / Math.PI,
  };
}
