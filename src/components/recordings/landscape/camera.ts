/** Where the reader looks at the landscape from, and where its points land on the screen. */

export type Point = [x: number, y: number, z: number];

/** Angles in radians: `turn` goes around the landscape and `tilt` rises from level to straight overhead. */
export interface Angles {
  turn: number;
  tilt: number;
}

/** Half the landscape's width, its height and half its length. */
export type HalfSize = Point;

const OVERHEAD = Math.PI / 2;
const LOWEST_TILT = 0.12;

/** The views the reader can go straight to. */
export const VIEWS = {
  front: { turn: 0, tilt: 0.38 },
  side: { turn: -Math.PI / 2, tilt: 0.42 },
} satisfies Record<string, Angles>;

/** The angles after turning and tilting by some more, never below the ground nor past overhead. */
export const turnedBy = ({ turn, tilt }: Angles, by: Angles): Angles => ({
  turn: turn + by.turn,
  tilt: Math.min(OVERHEAD, Math.max(LOWEST_TILT, tilt + by.tilt)),
});

const FULL_TURN = 2 * Math.PI;

/** The same view as `angles`, counted in the full turns that put it closest to `goal`. */
export const closestTo = (goal: Angles, { turn, tilt }: Angles): Angles => ({
  turn: turn + FULL_TURN * Math.round((goal.turn - turn) / FULL_TURN),
  tilt,
});

/** Wide enough for the front edge to fill a view of this shape. */
export const sizeFor = (aspect: number): HalfSize => [
  Math.min(3.6, Math.max(1.1, aspect * 1.2)),
  0.8,
  1.7,
];

const LENS = 1 / Math.tan((32 * Math.PI) / 360);
const NEAR = 0.1;
const FAR = 60;
// Room left beside the landscape, and above it for the names.
const SIDE_ROOM = 1.03;
const UPRIGHT_ROOM = 1.3;
const RESTS_AT = -0.86;
const NEAREST = 2;
const FARTHEST = 40;

// In pixels, for the labels under the front edge.
const LABEL_ROOM = 38;

/** Where the landscape rests in a view this many pixels high, with room for the labels under it. */
export const restsAbove = (height: number) =>
  Math.max(RESTS_AT, (2 * LABEL_ROOM) / height - 1);

const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * The matrix, in WebGL's column order, that fits the whole landscape in a view
 * of this shape. Its lowest corner rests at `restsAt`, from -1 at the bottom of
 * the view to 1 at the top.
 */
export function cameraFor(
  { turn, tilt }: Angles,
  aspect: number,
  size: HalfSize,
  restsAt = RESTS_AT,
) {
  const [sinTurn, cosTurn] = [Math.sin(turn), Math.cos(turn)];
  const [sinTilt, cosTilt] = [Math.sin(tilt), Math.cos(tilt)];
  const right: Point = [cosTurn, 0, -sinTurn];
  const up: Point = [-sinTurn * sinTilt, cosTilt, -cosTurn * sinTilt];
  const back: Point = [sinTurn * cosTilt, sinTilt, cosTurn * cosTilt];
  const center: Point = [0, size[1] * 0.35, 0];

  const corners = [-1, 1].flatMap((x) =>
    [0, 1].flatMap((y) =>
      [-1, 1].map((z): Point => [
        x * size[0],
        y * size[1] - center[1],
        z * size[2],
      ]),
    ),
  );
  const distance = corners.reduce((farthest, corner) => {
    const across = (Math.abs(dot(corner, right)) * LENS * SIDE_ROOM) / aspect;
    const upward = Math.abs(dot(corner, up)) * LENS * UPRIGHT_ROOM;
    return Math.max(farthest, dot(corner, back) + Math.max(across, upward));
  }, NEAREST);
  const away = Math.min(FARTHEST, distance);

  const lowest = Math.min(
    ...corners.map(
      (corner) => (dot(corner, up) * LENS) / (away - dot(corner, back)),
    ),
  );
  const drop = restsAt - lowest;

  const depth = (FAR + NEAR) / (NEAR - FAR);
  const depthShift = (2 * FAR * NEAR) / (NEAR - FAR);
  const columns = [0, 1, 2].flatMap((axis) => [
    (right[axis] * LENS) / aspect,
    up[axis] * LENS - drop * back[axis],
    back[axis] * depth,
    -back[axis],
  ]);
  const backShift = -dot(center, back) - away;
  return new Float32Array([
    ...columns,
    (-dot(center, right) * LENS) / aspect,
    -dot(center, up) * LENS - drop * backShift,
    backShift * depth + depthShift,
    -backShift,
  ]);
}

/** Where a point lands, as shares of the view's width and height from its top left. */
export function onScreen(camera: Float32Array, [x, y, z]: Point) {
  const row = (i: number) =>
    camera[i] * x + camera[4 + i] * y + camera[8 + i] * z + camera[12 + i];
  return { left: 0.5 + row(0) / row(3) / 2, top: 0.5 - row(1) / row(3) / 2 };
}

/** Where a frequency, from 0 to 1, is on the landscape's front edge, in shares of the view. */
export const frontEdge = (
  camera: Float32Array,
  size: HalfSize,
  frequency: number,
) => onScreen(camera, [(frequency * 2 - 1) * size[0], 0, size[2]]);

const FREQUENCIES_TRIED = 1000;

/** The frequency on the front edge closest to a place in the view, both in pixels. */
export function frequencyNear(
  camera: Float32Array,
  size: HalfSize,
  { x, y, width, height }: Record<"x" | "y" | "width" | "height", number>,
) {
  let nearest = { frequency: 0, distance: Infinity };
  for (let i = 0; i <= FREQUENCIES_TRIED; i++) {
    const frequency = i / FREQUENCIES_TRIED;
    const { left, top } = frontEdge(camera, size, frequency);
    const distance = Math.hypot(left * width - x, top * height - y);
    if (distance < nearest.distance) nearest = { frequency, distance };
  }
  return nearest.frequency;
}
