/** Lay out a depth figure: the photograph's layers along the line from Earth, seen from a little to the side and above. */
import type { DepthScale } from "@/utils/depth-scale";

const RADIANS = Math.PI / 180;

// Matched by eye to the Auriga experiment: turned 20 degrees, the layers
// stand apart while each one still faces the reader. A figure can turn
// farther when its layers are close together along the axis.
const USUAL_TURN = 20;
// Looking down 17 degrees, the axis along the bottom of the Pinwheel's figure
// climbs a little toward the far end. Judged by eye.
const RISE = 17 * RADIANS;

// On an axis in powers of ten, the layers still grow from a point at Earth,
// but not to scale: the farthest is as wide as this share of the axis's
// length. Judged by eye.
const FARTHEST_ON_POWERS = 0.45;

interface Area {
  width: number;
  height: number;
  /** Room kept clear inside each edge, for the axis's marks and the names. */
  padding: { top: number; right: number; bottom: number; left: number };
}

/**
 * Where the pixels of a photograph `width` by `height` fall in a figure
 * `area`, on a layer `at` a share of the way along the axis, seen `turn`
 * degrees to the side. The layers grow from a point at Earth, as the view
 * from Earth does, so each pixel stays on a straight line from Earth. On an
 * even axis a layer is as wide as the photograph's `angle` in radians spans
 * at its distance. Earth and the farthest layer fill the area inside its
 * padding.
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
  const side = turn * RADIANS;
  const farthest = kind === "even" ? angle : FARTHEST_ON_POWERS;
  const turned = (x: number, y: number, at: number): [number, number] => {
    const u = ((x - width / 2) / width) * at * farthest;
    const v = ((y - height / 2) / width) * at * farthest;
    const ahead = -u * Math.sin(side) + at * Math.cos(side);
    return [
      u * Math.cos(side) + at * Math.sin(side),
      v * Math.cos(RISE) - ahead * Math.sin(RISE),
    ];
  };

  const corners = [0, 1].flatMap((at) =>
    [
      [0, 0],
      [width, 0],
      [0, height],
      [width, height],
    ].map(([x, y]) => turned(x, y, at)),
  );
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [spanX, spanY] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const { padding } = area;
  const roomX = area.width - padding.left - padding.right;
  const roomY = area.height - padding.top - padding.bottom;
  const scale = Math.min(roomX / spanX, roomY / spanY);
  const offsetX = padding.left + (roomX - spanX * scale) / 2;
  const offsetY = padding.top + (roomY - spanY * scale) / 2;

  const point = (x: number, y: number, at: number): [number, number] => {
    const [tx, ty] = turned(x, y, at);
    return [offsetX + (tx - left) * scale, offsetY + (ty - top) * scale];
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
