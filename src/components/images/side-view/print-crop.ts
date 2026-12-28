/** Chooses the part of the photograph that an object's print shows. */
import { halfHeightOf, halfWidthOf } from "@/utils/object-labels";

// A print shows a little sky around the outline, so the object doesn't
// touch the print's edges.
const SKY_AROUND = 1.15;
// A print is at most this much longer one way than the other, so a long,
// thin object still gets a print that reads as a photograph.
const LONGEST = 1.5;
// Away from the photograph's edges, a print shows at least this share of its
// width each way, so a tiny object is shown small, with the sky around it,
// rather than enlarged into a blur. Matched to NGC 5477 beside the Pinwheel,
// to show it at about the same scale as the galaxies next to it.
const SMALLEST = 0.0275;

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
  const least = SMALLEST * width;
  const [left, right] = span(x, Math.max(across, down / LONGEST, least), width);
  const [top, bottom] = span(
    y,
    Math.max(down, across / LONGEST, least),
    height,
  );
  return { x: left, y: top, width: right - left, height: bottom - top };
}
