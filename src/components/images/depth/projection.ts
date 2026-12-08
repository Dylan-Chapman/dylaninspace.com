/**
 * Where things are in the 3D view, and where they appear on the stage.
 *
 * Earth is at the origin, looking along z toward the photograph; x and y
 * follow the photograph's pixels, so y points down the photograph. A plate
 * solve is the same projection a pinhole camera makes, so a star at a pixel
 * lies along the ray through that pixel, at its distance, and the view from
 * Earth shows every star exactly where the photograph has it. Distances are in
 * light-years.
 */
import type { PlateSolve } from "@/utils/stars";
import type { Travel } from "./travel";

// Points nearer the reader than this, in light-years, aren't marked or chosen.
export const NEAREST_MARK = 0.5;

const RADIANS_PER_DEGREE = Math.PI / 180;

/**
 * Where the reader is: how far along the way, and which point of the
 * photograph is in the middle of the stage, in the photograph's pixels.
 */
export interface Spot {
  along: number;
  x: number;
  y: number;
}

/**
 * How large the stage is on the page, and how many pixels the canvas that
 * draws it has.
 */
export type StageSize = Pick<
  HTMLCanvasElement,
  "clientWidth" | "clientHeight" | "width" | "height"
>;

export type Projection = ReturnType<typeof projectionFor>;

export function projectionFor(
  photographed: {
    plateSolve: PlateSolve;
    width: number;
    height: number;
    distance: number;
  },
  canvas: StageSize,
  { lightYearsFromEarth }: Travel,
) {
  const { plateSolve: solve, width, height, distance: nebula } = photographed;
  // How much sky one pixel of the photograph spans, in radians.
  const pixel =
    Math.sqrt(Math.abs(solve.CD1_1 * solve.CD2_2 - solve.CD1_2 * solve.CD2_1)) *
    RADIANS_PER_DEGREE;

  // Where a pixel of the photograph lies at a distance.
  const place = (x: number, y: number, distance: number) => {
    const dx = (x - solve.CRPIX1) * pixel;
    const dy = (y - solve.CRPIX2) * pixel;
    const length = Math.hypot(dx, dy, 1);
    return [
      (dx / length) * distance,
      (dy / length) * distance,
      distance / length,
    ];
  };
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
    const aspect = canvas.width / canvas.height;
    return Math.max((height / 2) * pixel, ((width / 2) * pixel) / aspect);
  };
  // How many pixels of the canvas one pixel of the photograph spans, for
  // something as far away as the photograph is from Earth.
  const canvasPixelsPerPhotoPixel = () =>
    (canvas.height / 2 / halfHeightOfView()) * pixel;
  // How many of the photograph's pixels one pixel of the stage spans. The
  // photograph grows by the same factor that the distance left to it shrinks.
  const photoPixelsPerPixel = (along: number) =>
    (2 * halfHeightOfView()) /
    pixel /
    canvas.clientHeight /
    (nebula / (nebula - lightYearsFromEarth(along)));

  // The reader never turns. They travel toward the photograph and move
  // sideways only as far as keeps the photograph covering the stage, so at
  // Earth they can't move sideways at all, and coming back to Earth always
  // shows the photograph exactly as it was taken. Across a direction where
  // the photograph is smaller than the stage, it stays centered.
  function within(along: number, x: number, y: number): [number, number] {
    const scale = photoPixelsPerPixel(along);
    const fit = (at: number, half: number, size: number) =>
      half >= size / 2 ? size / 2 : Math.min(size - half, Math.max(half, at));
    return [
      fit(x, (canvas.clientWidth / 2) * scale, width),
      fit(y, (canvas.clientHeight / 2) * scale, height),
    ];
  }

  // Where the reader's eye is, and the point of the photograph's plane in the
  // middle of the view.
  function camera(spot: Spot) {
    const fromEarth = lightYearsFromEarth(spot.along);
    // While travel eases, the middle of the view can briefly be nearer an
    // edge than the distance allows, so it's kept inside here too.
    const [x, y] = within(spot.along, spot.x, spot.y);
    const aim = onPlane(x, y);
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
  // its middle. The photograph's plane is shown at a known scale, so the
  // point is followed along the line from the eye to where it meets the plane.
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

  // How far a point on the stage is from its middle, in pixels.
  const fromMiddle = (point: { x: number; y: number }) => [
    point.x - canvas.clientWidth / 2,
    point.y - canvas.clientHeight / 2,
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
    camera,
    onStage,
    fromMiddle,
  };
}
