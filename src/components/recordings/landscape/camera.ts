/** Where the reader looks at the landscape from, and where its points land on the screen. */
import { SLOPES_BELOW } from "./surface";

export type Point = [x: number, y: number, z: number];

/** Angles in radians: `turn` goes around the landscape and `tilt` rises from level to straight overhead. */
export interface Angles {
  turn: number;
  tilt: number;
}

/** Half the landscape's width, its height and half its length. */
export type HalfSize = Point;

// The landscape slopes to the ground toward its lowest and highest
// frequencies, so nothing stands tall outside this share of its width.
const TALL_WITHIN = 1 - 2 * SLOPES_BELOW;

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

/**
 * The landscape's size in a view of this shape. Whichever way runs across the
 * view is stretched or narrowed until the landscape fills both the width and
 * the height it has, so the size changes as the landscape turns.
 */
export function sizeFor(aspect: number, turn: number, room: Room): HalfSize {
  const wideness = aspect / (1 - room.above - room.below);
  const across = Math.min(3.6, Math.max(0.6, WIDTH_TO_FILL * wideness));
  const away = 1.7;
  const turned = Math.sin(turn) ** 2;
  return [
    across + (away - across) * turned,
    0.8,
    away + (across - away) * turned,
  ];
}

const LENS = 1 / Math.tan((32 * Math.PI) / 360);
const NEAR = 0.1;
const FAR = 60;
// Found by trying values until the front view filled both ways.
const WIDTH_TO_FILL = 0.68;
const SIDE_ROOM = 0.03;
const RESTS_AT = 0.07;
const ROOM_ABOVE = 0.04;
const CLOSEST = 0.5;
const FARTHEST = 40;

// In pixels, for the labels under the front edge, and for the names above.
const LABEL_ROOM = 38;
const NAME_ROOM = 104;
const MOST_NAME_ROOM = 0.3;

/** The space kept clear above and below the landscape, in shares of the view's height. */
export interface Room {
  above: number;
  below: number;
}

/** The space to keep clear in a view this many pixels high, for the labels under the landscape and any names above it. */
export const roomIn = (height: number, named: boolean): Room => ({
  above: named ? Math.min(MOST_NAME_ROOM, NAME_ROOM / height) : ROOM_ABOVE,
  below: Math.max(RESTS_AT, LABEL_ROOM / height),
});

const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * The matrix, in WebGL's column order, that shows the whole landscape as large
 * as it can be in a view of this shape. It's centered across the view, and its
 * lowest corner rests just above the room kept below it.
 */
export function cameraFor(
  { turn, tilt }: Angles,
  aspect: number,
  size: HalfSize,
  room: Room,
) {
  const [sinTurn, cosTurn] = [Math.sin(turn), Math.cos(turn)];
  const [sinTilt, cosTilt] = [Math.sin(tilt), Math.cos(tilt)];
  const right: Point = [cosTurn, 0, -sinTurn];
  const up: Point = [-sinTurn * sinTilt, cosTilt, -cosTurn * sinTilt];
  const back: Point = [sinTurn * cosTilt, sinTilt, cosTurn * cosTilt];
  const corners = [-1, 1].flatMap((x) =>
    [0, 1].flatMap((y) =>
      [-1, 1].map((z) => {
        const within = y === 0 ? 1 : TALL_WITHIN;
        const corner: Point = [x * within * size[0], y * size[1], z * size[2]];
        return {
          across: (dot(corner, right) * LENS) / aspect,
          upward: dot(corner, up) * LENS,
          nearer: dot(corner, back),
        };
      }),
    ),
  );
  /** Where the landscape's edges are in the view, seen from this far away. */
  const edgesFrom = (away: number) => {
    const lefts = corners.map((c) => c.across / (away - c.nearer));
    const heights = corners.map((c) => c.upward / (away - c.nearer));
    return {
      left: Math.min(...lefts),
      right: Math.max(...lefts),
      bottom: Math.min(...heights),
      top: Math.max(...heights),
    };
  };

  // The view is 2 across and 2 high. Halving the distances left to try each
  // time finds the closest that fits.
  let near = Math.max(...corners.map((c) => c.nearer)) + CLOSEST;
  let away = FARTHEST;
  for (let i = 0; i < 24; i++) {
    const middle = (near + away) / 2;
    const { left, right, bottom, top } = edgesFrom(middle);
    const fits =
      right - left <= 2 - 2 * SIDE_ROOM &&
      top - bottom <= 2 - 2 * (room.above + room.below);
    if (fits) away = middle;
    else near = middle;
  }
  const edges = edgesFrom(away);
  const shift = -(edges.left + edges.right) / 2;
  const drop = 2 * room.below - 1 - edges.bottom;

  const depth = (FAR + NEAR) / (NEAR - FAR);
  const depthShift = (2 * FAR * NEAR) / (NEAR - FAR);
  const columns = [0, 1, 2].flatMap((axis) => [
    (right[axis] * LENS) / aspect - shift * back[axis],
    up[axis] * LENS - drop * back[axis],
    back[axis] * depth,
    -back[axis],
  ]);
  return new Float32Array([
    ...columns,
    shift * away,
    drop * away,
    depthShift - away * depth,
    away,
  ]);
}

/** Where a point lands, as shares of the view's width and height from its top left. */
export function onScreen(camera: Float32Array, [x, y, z]: Point) {
  const row = (i: number) =>
    camera[i] * x + camera[4 + i] * y + camera[8 + i] * z + camera[12 + i];
  return { left: 0.5 + row(0) / row(3) / 2, top: 0.5 - row(1) / row(3) / 2 };
}

/** Where a frequency is on the ground, in shares of the view. `age` goes from 0 at the front edge to 1 at the back. */
export const onGround = (
  camera: Float32Array,
  size: HalfSize,
  frequency: number,
  age: number,
) =>
  onScreen(camera, [(frequency * 2 - 1) * size[0], 0, (1 - 2 * age) * size[2]]);

const FREQUENCIES_TRIED = 1000;

/** The frequency closest to a place in the view, in pixels, along the ground at one age. */
export function frequencyNear(
  camera: Float32Array,
  size: HalfSize,
  age: number,
  { x, y, width, height }: Record<"x" | "y" | "width" | "height", number>,
) {
  let nearest = { frequency: 0, distance: Infinity };
  for (let i = 0; i <= FREQUENCIES_TRIED; i++) {
    const frequency = i / FREQUENCIES_TRIED;
    const { left, top } = onGround(camera, size, frequency, age);
    const distance = Math.hypot(left * width - x, top * height - y);
    if (distance < nearest.distance) nearest = { frequency, distance };
  }
  return nearest.frequency;
}
