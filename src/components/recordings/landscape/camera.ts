/** Where the reader looks at the landscape from, and where its points land on the screen. */
import { mix } from "./glide";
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

/** Whether the landscape is seen straight on, from the front, the back or a side. */
export const isStraightOn = (turn: number) =>
  Math.abs(Math.sin(2 * turn)) < 1e-6;

/**
 * The landscape's size in a view of this shape. Seen straight on, whichever
 * way runs across the view is stretched or narrowed until the landscape fills
 * both the width and the height it has. As `pullBack` goes from 0 to 1, it
 * takes a shape between the front's and the side's, which it keeps while it
 * turns.
 */
export function sizeFor(
  aspect: number,
  turn: number,
  room: Room,
  pullBack = 0,
): HalfSize {
  const wideness = aspect / (1 - room.above - room.below);
  const across = Math.min(3.6, Math.max(0.6, WIDTH_TO_FILL * wideness));
  const away = 1.7;
  const turned = mix(Math.sin(turn) ** 2, 0.5, pullBack);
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
const LABELS_NEED = 30;
const NAME_ROOM = 104;
const MOST_NAME_ROOM = 0.3;

/** The space kept clear above and below the landscape, in shares of the view's height. */
export interface Room {
  above: number;
  below: number;
  /** The least space below that the labels fit in. A corner may dip this low as the landscape turns, so a slight turn needs less pulling back. */
  belowCorners: number;
}

/** The space to keep clear in a view this many pixels high, for the labels under the landscape and any names above it. */
export const roomIn = (height: number, named: boolean): Room => ({
  above: named ? Math.min(MOST_NAME_ROOM, NAME_ROOM / height) : ROOM_ABOVE,
  below: Math.max(RESTS_AT, LABEL_ROOM / height),
  belowCorners: LABELS_NEED / height,
});

const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Which ways are right, up and back for a reader looking from these angles. */
function waysFrom({ turn, tilt }: Angles) {
  const [sinTurn, cosTurn] = [Math.sin(turn), Math.cos(turn)];
  const [sinTilt, cosTilt] = [Math.sin(tilt), Math.cos(tilt)];
  return {
    right: [cosTurn, 0, -sinTurn] as Point,
    up: [-sinTurn * sinTilt, cosTilt, -cosTurn * sinTilt] as Point,
    back: [sinTurn * cosTilt, sinTilt, cosTurn * cosTilt] as Point,
  };
}

/** How far away the reader is, and how high the middle of the landscape is in the view, which is 2 high with 0 at its center. */
interface Fit {
  away: number;
  middle: number;
}

/** Shows all of these points as large as they can be, with the lowest just above the room kept below. The landscape's middle is centered across the view. */
function closestFit(
  points: Point[],
  angles: Angles,
  aspect: number,
  room: Room,
): Fit {
  const { right, up, back } = waysFrom(angles);
  const seen = points.map((point) => ({
    across: (Math.abs(dot(point, right)) * LENS) / aspect,
    upward: dot(point, up) * LENS,
    nearer: dot(point, back),
  }));
  /** How far the points reach in the view, seen from this far away. */
  const reachFrom = (away: number) => {
    let [side, bottom, top] = [0, Infinity, -Infinity];
    for (const { across, upward, nearer } of seen) {
      side = Math.max(side, across / (away - nearer));
      bottom = Math.min(bottom, upward / (away - nearer));
      top = Math.max(top, upward / (away - nearer));
    }
    return { side, bottom, top };
  };

  // Halving the distances left to try each time finds the closest that fits.
  let near = Math.max(...seen.map(({ nearer }) => nearer)) + CLOSEST;
  let away = FARTHEST;
  for (let i = 0; i < 24; i++) {
    const between = (near + away) / 2;
    const { side, bottom, top } = reachFrom(between);
    const fits =
      side <= 1 - SIDE_ROOM &&
      top - bottom <= 2 - 2 * (room.above + room.below);
    if (fits) away = between;
    else near = between;
  }
  return { away, middle: 2 * room.below - 1 - reachFrom(away).bottom };
}

/** The corners of the landscape's ground, and of the tall part above it. */
const cornersOf = ([x, y, z]: HalfSize): Point[] =>
  [-1, 1].flatMap((right) =>
    [-1, 1].flatMap((front): Point[] => [
      [right * x, 0, front * z],
      [right * x * TALL_WITHIN, y, front * z],
    ]),
  );

/** The circles the landscape's corners go around as it turns. */
const circlesOf = (size: HalfSize): Point[] =>
  cornersOf(size)
    .slice(0, 2)
    .flatMap(([x, y, z]) =>
      Array.from({ length: 32 }, (_, i): Point => {
        const around = (i / 32) * 2 * Math.PI;
        const reach = Math.hypot(x, z);
        return [Math.sin(around) * reach, y, Math.cos(around) * reach];
      }),
    );

const mixFits = (from: Fit, to: Fit, share: number): Fit => ({
  away: mix(from.away, to.away, share),
  middle: mix(from.middle, to.middle, share),
});

/**
 * How to fit the landscape in the view as it turns. Fitting it closely at every
 * turn would make it slide and swell, which is dizzying. So only the views
 * straight on fit closely, and with `pullBack` at 1 there's room for the whole
 * circle it turns in, around a middle that stays put.
 */
function fitsFor(tilt: number, aspect: number, room: Room) {
  const straightOn = (turn: number) =>
    closestFit(
      cornersOf(sizeFor(aspect, turn, room)),
      { turn, tilt },
      aspect,
      room,
    );
  const [front, side] = [straightOn(0), straightOn(Math.PI / 2)];
  const circles = circlesOf(sizeFor(aspect, 0, room, 1));
  const roomy = closestFit(circles, { turn: 0, tilt }, aspect, room);
  return (turn: number, pullBack: number) =>
    mixFits(mixFits(front, side, Math.sin(turn) ** 2), roomy, pullBack);
}

/** How far the view has to pull back, from 0 to 1, for the whole landscape to show from these angles, clear of the names above it and the labels below. */
export function pullBackNeeded(angles: Angles, aspect: number, room: Room) {
  const { turn, tilt } = angles;
  if (isStraightOn(turn)) return 0;
  const { right, up, back } = waysFrom(angles);
  const fitAt = fitsFor(tilt, aspect, room);
  const isInView = (pullBack: number) => {
    const { away, middle } = fitAt(turn, pullBack);
    return cornersOf(sizeFor(aspect, turn, room, pullBack)).every((corner) => {
      const scale = LENS / (away - dot(corner, back));
      const across = Math.abs(dot(corner, right) * scale) / aspect;
      const height = dot(corner, up) * scale + middle;
      return (
        across <= 1 - SIDE_ROOM &&
        height >= 2 * room.belowCorners - 1 &&
        height <= 1 - 2 * room.above
      );
    });
  };
  let [tooClose, farEnough] = [0, 1];
  for (let i = 0; i < 10; i++) {
    const between = (tooClose + farEnough) / 2;
    if (isInView(between)) farEnough = between;
    else tooClose = between;
  }
  return farEnough;
}

/** The matrix, in WebGL's column order, that shows the whole landscape in a view of this shape. */
export function cameraFor(
  angles: Angles,
  aspect: number,
  room: Room,
  pullBack = 0,
) {
  const { right, up, back } = waysFrom(angles);
  const { away, middle } = fitsFor(
    angles.tilt,
    aspect,
    room,
  )(angles.turn, pullBack);
  const depth = (FAR + NEAR) / (NEAR - FAR);
  const depthShift = (2 * FAR * NEAR) / (NEAR - FAR);
  const columns = [0, 1, 2].flatMap((axis) => [
    (right[axis] * LENS) / aspect,
    up[axis] * LENS - middle * back[axis],
    back[axis] * depth,
    -back[axis],
  ]);
  return new Float32Array([
    ...columns,
    0,
    middle * away,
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

/** How far the landscape's nearest and farthest corners are from the reader. */
export function distancesOf(camera: Float32Array, size: HalfSize) {
  const distances = cornersOf(size).map(
    ([x, y, z]) => camera[3] * x + camera[7] * y + camera[11] * z + camera[15],
  );
  return { nearest: Math.min(...distances), farthest: Math.max(...distances) };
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
