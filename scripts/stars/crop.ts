/** The part of a photograph around an object with a trip in 3D, where fainter stars are saved. */
import { outlineAround, type Outline } from "../../src/utils/outline-around.ts";

/** Part of the photograph, in its pixels, and the size of the whole photograph. */
export interface Crop {
  left: number;
  top: number;
  width: number;
  height: number;
  photograph: { width: number; height: number };
}

// How far past the object's outline the crop reaches on each side, as a share
// of the outline's width or height, to take in the stars around it.
// Chosen by eye on IC 410 in the Flaming Star mosaic.
const MARGIN = 0.4;
// The crop is at least this share of the photograph's shorter side, so a
// small object's trip still has room to travel among its stars.
const SMALLEST = 1 / 3;

/** The part of a photograph `width` by `height` pixels around the object inside `outline`. */
export function cropAround(
  outline: Outline,
  photograph: { width: number; height: number },
): Crop {
  const { x, y, rx: across, ry: down } = outlineAround([outline]);
  const smallest =
    (SMALLEST * Math.min(photograph.width, photograph.height)) / 2;
  const half = (reach: number, size: number) =>
    Math.min(size / 2, Math.max(smallest, reach * (1 + MARGIN)));
  const halfWidth = half(across, photograph.width);
  const halfHeight = half(down, photograph.height);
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
