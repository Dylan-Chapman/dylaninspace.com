/** The part of a photograph that a trip to one object in it shows. */
import type { ObjectInView } from "./other-objects.ts";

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
