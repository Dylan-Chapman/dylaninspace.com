/** Lay out a depth figure: the photograph's layers along the line from Earth, seen from a little to the side and above. */
import type { DepthScale } from "@/utils/depth-scale";

const RADIANS = Math.PI / 180;

// Turned 35 degrees and looking down 17, the layers stand apart while each
// still faces the reader, and the axis along the bottom climbs only a little
// toward the far end. Judged by eye on the Pinwheel and Auriga.
const USUAL_TURN = 35;
const RISE = 17 * RADIANS;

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
 * Where the pixels of a photograph `width` by `height` fall in a figure
 * `area`, on a layer `at` a share of the way along the axis, seen `turn`
 * degrees to the side. The layers grow from a point at Earth, as the view
 * from Earth does, so each pixel stays on a straight line from Earth. On an
 * even axis a layer is as wide as the photograph's `angle` in radians spans
 * at its distance, unless that's too narrow to see. Earth and the farthest
 * layer fill the area inside its padding.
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
  const farthest = Math.max(kind === "even" ? angle : 0, NARROWEST_FAR_LAYER);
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
