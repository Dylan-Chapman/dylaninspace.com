/** Chooses the part of the photograph that an object's color print shows. */
import { halfHeightOf, halfWidthOf } from "@/utils/object-labels";

// A print shows a little sky around the outline, so the object doesn't
// touch the print's edges.
const SKY_AROUND = 1.15;
// A print is at most this much longer one way than the other, so a long,
// thin object still gets a print that reads as a photograph.
const LONGEST = 1.5;

/**
 * The rectangle around an outline, in the photograph's pixels, trimmed where
 * it runs past the edges of a photograph `width` by `height`. It's trimmed
 * rather than shifted inward, which would bring in more of a neighboring
 * object than of the outline's own.
 */
export function printCrop(
  {
    x,
    y,
    rx,
    ry,
    rotation,
  }: { x: number; y: number; rx: number; ry: number; rotation: number },
  width: number,
  height: number,
) {
  const turn = (rotation * Math.PI) / 180;
  const across = 2 * halfWidthOf(rx, ry, turn) * SKY_AROUND;
  const down = 2 * halfHeightOf(rx, ry, turn) * SKY_AROUND;
  const span = (middle: number, size: number, length: number) => [
    Math.max(middle - size / 2, 0),
    Math.min(middle + size / 2, length),
  ];
  const [left, right] = span(x, Math.max(across, down / LONGEST), width);
  const [top, bottom] = span(y, Math.max(down, across / LONGEST), height);
  return { x: left, y: top, width: right - left, height: bottom - top };
}
