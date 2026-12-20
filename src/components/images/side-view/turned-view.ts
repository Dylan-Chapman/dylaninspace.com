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
 * The drawing turns around the middle of the axis, which stays put, and it's
 * sized so that every turn the reader can choose fits inside the area's
 * padding, so it keeps its size as it turns.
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
  const farthest = Math.max(kind === "even" ? angle : 0, NARROWEST_FAR_LAYER);
  // Where a point is seen from `degrees` to the side, from the middle of the
  // axis, before the drawing is scaled to fit.
  const seenFrom = (degrees: number) => {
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
  const swept = { left: 0, right: 0, top: 0, bottom: 0 };
  for (let degrees = TURNS.least; degrees <= TURNS.most; degrees++) {
    const seen = seenFrom(degrees);
    for (const { x, y, at } of corners) {
      const [cx, cy] = seen(x, y, at);
      swept.left = Math.min(swept.left, cx);
      swept.right = Math.max(swept.right, cx);
      swept.top = Math.min(swept.top, cy);
      swept.bottom = Math.max(swept.bottom, cy);
    }
  }
  const { padding } = area;
  const roomX = area.width - padding.left - padding.right;
  const roomY = area.height - padding.top - padding.bottom;
  const spanX = swept.right - swept.left;
  const spanY = swept.bottom - swept.top;
  const scale = Math.min(roomX / spanX, roomY / spanY);
  const middleX =
    padding.left + (roomX - spanX * scale) / 2 - swept.left * scale;
  const middleY = padding.top + (roomY - spanY * scale) / 2 - swept.top * scale;

  const seen = seenFrom(Math.min(Math.max(turn, TURNS.least), TURNS.most));
  const point = (x: number, y: number, at: number): [number, number] => {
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
  return { point, layer };
}
