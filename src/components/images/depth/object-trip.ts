/** The 3D view's scene for a trip to one of the other objects alone: the photograph cropped around it, at the object's own distance. */
import { labelName, type ObjectInView } from "@/utils/other-objects";
import type { PlateSolve, Stars } from "@/utils/stars";
import type { Scene } from "./depth-view";

/** Part of the photograph, in its pixels, and the size of the whole photograph. */
export interface Crop {
  left: number;
  top: number;
  width: number;
  height: number;
  photograph: { width: number; height: number };
}

type Outline = ObjectInView["outline"];

// How far past the object's outline the crop reaches on each side, as a share
// of the outline's width or height, so the trip shows what's around it.
// Chosen by eye on IC 410 in the Flaming Star mosaic.
const MARGIN = 0.4;
// The crop is at least this share of the photograph's shorter side, so a
// small object's trip still has room to travel among its stars.
const SMALLEST = 1 / 3;

/** The part of a photograph `width` by `height` pixels that a trip to the object inside `outline` shows. */
export function cropAround(
  { x, y, rx, ry, rotation }: Outline,
  photograph: { width: number; height: number },
): Crop {
  const turn = (rotation * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const smallest =
    (SMALLEST * Math.min(photograph.width, photograph.height)) / 2;
  const half = (across: number, size: number) =>
    Math.min(size / 2, Math.max(smallest, across * (1 + MARGIN)));
  const halfWidth = half(Math.hypot(rx * cos, ry * sin), photograph.width);
  const halfHeight = half(Math.hypot(rx * sin, ry * cos), photograph.height);
  const width = Math.round(2 * halfWidth);
  const height = Math.round(2 * halfHeight);
  // Kept inside the photograph, so an object by its edge is off the middle.
  const start = (middle: number, length: number, size: number) =>
    Math.min(size - length, Math.max(0, Math.round(middle - length / 2)));
  return {
    left: start(x, width, photograph.width),
    top: start(y, height, photograph.height),
    width,
    height,
    photograph: { width: photograph.width, height: photograph.height },
  };
}

/**
 * How many times larger than the whole photograph the crop shows from
 * Earth, where each fits a stage `width` by `height`.
 */
export function magnifiedAtEarth(
  crop: Crop,
  stage: { width: number; height: number },
) {
  const fit = ({ width, height }: { width: number; height: number }) =>
    Math.max(width / stage.width, height / stage.height);
  return fit(crop.photograph) / fit(crop);
}

/** The plate solve of a crop of the photograph, counted from the crop's corner. */
export const solveIn = (solve: PlateSolve, crop: Crop): PlateSolve => ({
  ...solve,
  CRPIX1: solve.CRPIX1 - crop.left,
  CRPIX2: solve.CRPIX2 - crop.top,
});

/** The stars, placed on a crop of the photograph rather than the whole of it. */
export const starsIn = (stars: Stars, crop: Crop): Stars => ({
  ...stars,
  x: stars.x.map((x) => x - crop.left),
  y: stars.y.map((y) => y - crop.top),
});

/**
 * The scene for the trip to the object the entry lists as `simbad`, or
 * nothing if it has no trip of its own. It leaves out the trip in from the
 * ground, which ends at the whole photograph. The objects stay in the
 * entry's order, since their rings and names on the stage are found by it.
 */
export function sceneForTrip(scene: Scene, simbad: string): Scene | undefined {
  const others = scene.others ?? [];
  const object = others.find((other) => other.simbad === simbad);
  if (!object?.trip) return undefined;
  const crop = cropAround(object.outline, scene);
  const { sky: _, ...rest } = scene;
  return {
    ...rest,
    distance: object.trip.distance,
    name: object.trip.name,
    plateSolve: solveIn(scene.plateSolve, crop),
    width: crop.width,
    height: crop.height,
    crop,
    others: others.map((other) => ({
      ...other,
      outline: {
        ...other.outline,
        x: other.outline.x - crop.left,
        y: other.outline.y - crop.top,
      },
    })),
  };
}

/** A place the 3D view travels to, as the reader chooses it. */
interface Destination {
  /** The object it goes to alone, or nothing for the photographed object. */
  to?: string;
  /** Its name as a label shows it, such as "Tadpoles Nebula". */
  name: string;
  /** How far away it is, in light-years. */
  distance: number;
}

/**
 * Where the 3D view can travel: the photographed object first, then each
 * object with a trip of its own. Nothing when there's only the one, so
 * there's nothing to choose.
 */
export function destinationsOf(scene: Scene): Destination[] {
  const trips = (scene.others ?? []).flatMap((object) =>
    object.trip
      ? [
          {
            to: object.simbad,
            name: object.name,
            distance: object.trip.distance,
          },
        ]
      : [],
  );
  return trips.length
    ? [{ name: labelName(scene.name), distance: scene.distance }, ...trips]
    : [];
}
