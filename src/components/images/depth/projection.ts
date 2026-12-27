/** Where things are in the 3D view, and where they appear on the stage. */
import { degreesPerPixel, type PlateSolve } from "@/utils/stars";
import type { Travel } from "./travel";

// Points nearer the reader than this, in light-years, aren't marked or chosen.
export const NEAREST_MARK = 0.5;
// How far inside the stage's edges the view keeps a chosen star, in pixels,
// when the panel about it takes room from the stage.
const KEEP_CLEAR = 48;
// The photograph's own stars give way to the drawn ones before either has
// moved this many pixels from the other at the stage's corners, so no star is
// seen twice. The photograph's stars move as the photograph grows, and most
// drawn stars as a star at their typical distance would.
const FADED_WITHIN = 1;

const RADIANS_PER_DEGREE = Math.PI / 180;

/**
 * How far along a line, from 0 at its start to 1 at its end, it first comes
 * far enough ahead of the reader to be marked, given how far ahead its ends
 * are, or nothing if it never does. How far ahead a point is changes evenly
 * along the line, so the answer is exact.
 */
export function shareAheadOfReader(
  startAhead: number,
  endAhead: number,
): number | undefined {
  if (startAhead >= NEAREST_MARK) return 0;
  // A millionth of a light-year farther, so rounding can't put it behind the reader.
  const share = (NEAREST_MARK + 1e-6 - startAhead) / (endAhead - startAhead);
  return share > 0 && share < 1 ? share : undefined;
}

const clamp = (at: number, [low, high]: [number, number]) =>
  Math.min(high, Math.max(low, at));

/**
 * Where the reader is: how far along the way, and which point of the
 * photograph is in the middle of the stage, in the photograph's pixels.
 */
export interface Spot {
  along: number;
  x: number;
  y: number;
}

/** Where the photograph's edges are on the stage, in pixels of the page from its middle. */
export interface Edges {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** How large the stage is, in CSS pixels and in pixels of the screen. */
export interface StageSize {
  clientWidth: number;
  clientHeight: number;
  width: number;
  height: number;
}

// How much sky one pixel of the photograph spans, in radians.
const radiansPerPixel = (solve: PlateSolve) =>
  degreesPerPixel(solve) * RADIANS_PER_DEGREE;

/** A function that says where a pixel of the photograph lies at a distance. */
export function placeOnSky(solve: PlateSolve) {
  const pixel = radiansPerPixel(solve);
  return (x: number, y: number, distance: number) => {
    const dx = (x - solve.CRPIX1) * pixel;
    const dy = (y - solve.CRPIX2) * pixel;
    const length = Math.hypot(dx, dy, 1);
    return [
      (dx / length) * distance,
      (dy / length) * distance,
      distance / length,
    ];
  };
}

export type Projection = ReturnType<typeof projectionFor>;

/**
 * Functions that place a photograph's stars in the 3D view and work out
 * where things appear on the stage from wherever the reader is.
 *
 * Earth is at the origin, looking along z toward the photograph; x and y
 * follow the photograph's pixels, so y points down it. Distances are in
 * light-years. A plate solve is a pinhole camera's projection, so a star
 * placed along the ray through its pixel appears from Earth exactly where
 * the photograph has it.
 */
export function projectionFor(
  photographed: {
    plateSolve: PlateSolve;
    width: number;
    height: number;
    distance: number;
  },
  stage: StageSize,
  { lightYearsFromEarth, starsPassed }: Travel,
) {
  const { plateSolve: solve, width, height, distance: nebula } = photographed;
  const pixel = radiansPerPixel(solve);
  const place = placeOnSky(solve);
  // A flat plane at the object's distance is what the plate solve maps
  // evenly onto pixels, so the photograph's corners are a rectangle there.
  const onPlane = (x: number, y: number) => [
    (x - solve.CRPIX1) * pixel * nebula,
    (y - solve.CRPIX2) * pixel * nebula,
    nebula,
  ];
  const middle = onPlane(width / 2, height / 2);

  // From Earth, the photograph fits the stage, as the plain viewer shows it.
  const halfHeightOfView = () => {
    const aspect = stage.width / stage.height;
    return Math.max((height / 2) * pixel, ((width / 2) * pixel) / aspect);
  };
  // How many pixels of the canvas one pixel of the photograph spans, for
  // something as far away as the photograph is from Earth.
  const canvasPixelsPerPhotoPixel = () =>
    (stage.height / 2 / halfHeightOfView()) * pixel;
  // How many of the photograph's pixels one pixel of the stage spans. The
  // photograph grows by the same factor that the distance left to it shrinks.
  const photoPixelsPerPixel = (along: number) =>
    (2 * halfHeightOfView()) /
    pixel /
    stage.clientHeight /
    (nebula / (nebula - lightYearsFromEarth(along)));

  // The middle of the view, in the photograph's pixels, that puts a point in
  // the middle of the stage. With the middle of the view fixed, the eye
  // travels along a straight line to it, so the point is there from anywhere
  // along the way when that line passes through it.
  function middleOn(point: ArrayLike<number>): [number, number] {
    const behindPlane = point[2] / nebula - 1;
    const on = (axis: 0 | 1) =>
      (point[axis] - middle[axis] * behindPlane) / (pixel * nebula) +
      (axis ? solve.CRPIX2 : solve.CRPIX1);
    return [on(0), on(1)];
  }

  // Which middles of the view, in the photograph's pixels, keep a point at
  // least KEEP_CLEAR pixels inside the stage's edges, from `along`: a range
  // across and a range down, or nothing if the point isn't ahead. Moving the
  // middle moves the point the other way across the stage, more slowly the
  // farther away the point is.
  function middlesKeeping(point: ArrayLike<number>, along: number) {
    const fromEarth = lightYearsFromEarth(along);
    const ahead = point[2] - fromEarth;
    if (ahead < NEAREST_MARK) return undefined;
    const pixelsPerPhotoPixel =
      (nebula - fromEarth) / ahead / photoPixelsPerPixel(along);
    const center = middleOn(point);
    const range = (axis: 0 | 1, stageSize: number): [number, number] => {
      const room = Math.max(0, stageSize / 2 - KEEP_CLEAR);
      const reach = room / pixelsPerPhotoPixel;
      return [center[axis] - reach, center[axis] + reach];
    };
    return [range(0, stage.clientWidth), range(1, stage.clientHeight)];
  }

  // The middle of the view closest to the spot's own that still keeps a point
  // on the stage, or the spot's own if the point isn't ahead.
  function nearestMiddleKeeping(
    point: ArrayLike<number>,
    { along, x, y }: Spot,
  ): [number, number] {
    const keeping = middlesKeeping(point, along);
    return keeping ? [clamp(x, keeping[0]), clamp(y, keeping[1])] : [x, y];
  }

  // The reader never turns, and moves sideways only until an edge of the
  // photograph is where it was from Earth, or at the stage's edge if the
  // photograph covered the stage. So from Earth they can close in on anything
  // under the pointer, and back at Earth the photograph is exactly as taken.
  // Away from Earth, the view goes past the edges only as far as keeping the
  // `kept` point on the stage needs.
  //
  // On the way to a galaxy, the reader moves sideways only once past the
  // stars. A pixel of the photograph spans hundreds of light-years sideways
  // there, so the slightest drag would sweep the stars across the stage.
  function within(
    along: number,
    x: number,
    y: number,
    kept?: ArrayLike<number>,
  ): [number, number] {
    const scale = photoPixelsPerPixel(along);
    const keeping = kept && along > 0 ? middlesKeeping(kept, along) : undefined;
    const fromEarth = lightYearsFromEarth(along);
    const amongStars = fromEarth < starsPassed;
    const fit = (at: number, half: number, size: number, axis: 0 | 1) => {
      const edgeAsFromEarth = (size / 2) * (1 - fromEarth / nebula);
      const margin = amongStars ? size / 2 : Math.min(half, edgeAsFromEarth);
      let [low, high] = [margin, size - margin];
      if (keeping) {
        // Among the stars, the photograph barely moves as the view turns to
        // put a star in its middle.
        const [lowest, highest] = amongStars
          ? [middleOn(kept!)[axis], middleOn(kept!)[axis]]
          : keeping[axis];
        high = Math.max(high, lowest);
        low = Math.min(low, highest);
      }
      return clamp(at, [low, high]);
    };
    return [
      fit(x, (stage.clientWidth / 2) * scale, width, 0),
      fit(y, (stage.clientHeight / 2) * scale, height, 1),
    ];
  }

  // Where the middle of the view can be after easing from `before` toward
  // where the reader wants to be: inside `within`, or no farther outside it
  // than `before` was. While travel eases, `within` can shrink under a view
  // that was inside it; and a view that was let go past the edges, such as
  // when the reader closes the panel, glides back inside rather than jumping.
  function easedWithin(
    before: Spot,
    after: Spot,
    kept?: ArrayLike<number>,
  ): [number, number] {
    const [insideX, insideY] = within(before.along, before.x, before.y, kept);
    const [x, y] = within(after.along, after.x, after.y, kept);
    const noFurther = (at: number, inside: number, was: number) =>
      Math.min(
        inside + Math.max(0, was),
        Math.max(inside + Math.min(0, was), at),
      );
    return [
      noFurther(after.x, x, before.x - insideX),
      noFurther(after.y, y, before.y - insideY),
    ];
  }

  // Where the reader's eye is, and the point of the photograph's plane in the
  // middle of the view, for a spot as it is, even past the photograph's edges.
  function camera(spot: Spot) {
    const fromEarth = lightYearsFromEarth(spot.along);
    const aim = onPlane(spot.x, spot.y);
    // Travel alone follows the line from Earth to the middle of the
    // photograph, so the reader's offset from that line is how far the middle
    // of the view is from the middle of the photograph.
    const share = fromEarth / nebula;
    const eye = [
      aim[0] - middle[0] * (1 - share),
      aim[1] - middle[1] * (1 - share),
      fromEarth,
    ];
    return { fromEarth, eye, aim };
  }

  // Where a point ahead of the reader appears on the stage, in pixels from
  // its middle, found where the line from the eye through it meets the
  // photograph's plane, whose scale is known.
  function onStage(
    point: ArrayLike<number>,
    eye: number[],
    aim: number[],
    along: number,
  ) {
    const scale = photoPixelsPerPixel(along) * pixel * nebula;
    const out = (nebula - eye[2]) / (point[2] - eye[2]);
    return [0, 1].map(
      (axis) =>
        (eye[axis] + (point[axis] - eye[axis]) * out - aim[axis]) / scale,
    );
  }

  // Whether a drag can move the view at `along`, which it can't while the
  // whole photograph fits on the stage or the reader is among the stars.
  function canMoveSideways(along: number) {
    const [left, top] = within(along, 0, 0);
    const [right, bottom] = within(along, width, height);
    return right - left > 0.5 || bottom - top > 0.5;
  }

  // Where the photograph's edges are on the stage, in pixels from its middle,
  // from a spot with `aim` in the middle of the view.
  function photographOnStage(aim: number[], along: number): Edges {
    const scale = photoPixelsPerPixel(along) * pixel * nebula;
    const [left, top] = onPlane(0, 0);
    const [right, bottom] = onPlane(width, height);
    return {
      left: (left - aim[0]) / scale,
      top: (top - aim[1]) / scale,
      right: (right - aim[0]) / scale,
      bottom: (bottom - aim[1]) / scale,
    };
  }

  // How far the photograph with its stars has faded to the starless one with
  // the drawn stars over it, from 0 at Earth to 1, given the distance half the
  // stars are nearer than. Whichever is nearer, the photograph or those
  // stars, grows faster as the reader comes closer, and sets the pace.
  function starsDrawn(along: number, typicalStar: number) {
    const nearer = Math.min(nebula, typicalStar);
    const fromEarth = lightYearsFromEarth(along);
    if (fromEarth >= nearer) return 1;
    const grown = fromEarth / (nearer - fromEarth);
    const corner = Math.hypot(stage.clientWidth, stage.clientHeight) / 2;
    const faded = Math.min(1, (grown * corner) / FADED_WITHIN);
    return faded * faded * (3 - 2 * faded);
  }

  /**
   * Which of the photograph's pixels shows at a point of the stage, in pixels
   * from its middle, seen from `spot`.
   */
  function onPhotograph(spot: Spot, [right, down]: number[]) {
    const [x, y] = within(spot.along, spot.x, spot.y);
    const scale = photoPixelsPerPixel(spot.along);
    return [x + right * scale, y + down * scale];
  }

  const fromMiddle = (point: { x: number; y: number }) => [
    point.x - stage.clientWidth / 2,
    point.y - stage.clientHeight / 2,
  ];

  return {
    /** How far away the photographed object is, in light-years. */
    nebula,
    pixel,
    place,
    onPlane,
    halfHeightOfView,
    canvasPixelsPerPhotoPixel,
    photoPixelsPerPixel,
    within,
    onPhotograph,
    canMoveSideways,
    easedWithin,
    middleOn,
    middlesKeeping,
    nearestMiddleKeeping,
    camera,
    onStage,
    photographOnStage,
    starsDrawn,
    fromMiddle,
  };
}
