/**
 * Scales what an entry measured on its photograph, the plate solve and the
 * outlines, to the photograph file it uploads, so a larger or smaller copy
 * of the same photograph keeps them in place.
 */
import type { TracedOutline } from "./other-objects.ts";
import type { PlateSolve } from "./stars.ts";

export interface Size {
  width: number;
  height: number;
}

/** A plate solve with the size of the photograph it was measured on, in FITS's names. */
export type MeasuredSolve = PlateSolve & { NAXIS1: number; NAXIS2: number };

// Resizing rounds each side to a whole pixel, which changes the shape by a
// pixel or so; a crop changes it by far more.
const SAME_SHAPE = 0.005;

/**
 * How many of the file's pixels each measured pixel spans. A file of
 * another shape was cropped or padded, which no scale can make up for.
 */
export function scaleOf(measured: Size, file: Size): number {
  const across = file.width / measured.width;
  const down = file.height / measured.height;
  if (Math.abs(across / down - 1) > SAME_SHAPE) {
    throw new Error(
      `The photograph is ${file.width}×${file.height}, which isn't the shape of the ${measured.width}×${measured.height} one its plate solve and outlines were measured on. Measure them again on this one.`,
    );
  }
  return across;
}

/**
 * The size the plate solve and outlines were measured at. Outlines without a
 * plate solve are taken as measured on the file itself.
 */
function measuredSize(solve: MeasuredSolve | undefined, file: Size): Size {
  if (!solve) return file;
  // The scripts read the frontmatter without the schema that requires these.
  if (!solve.NAXIS1 || !solve.NAXIS2) {
    throw new Error(
      "The plate solve needs NAXIS1 and NAXIS2, the width and height of the photograph it was measured on.",
    );
  }
  return { width: solve.NAXIS1, height: solve.NAXIS2 };
}

/**
 * A plate solve on a photograph `scale` times as large. Pixels are counted
 * from the photograph's top-left corner, so the reference pixel moves with
 * the scale, and each pixel spans `scale` times less of the sky.
 */
export function scaledSolve(solve: PlateSolve, scale: number): PlateSolve {
  const { CRPIX1, CRPIX2, CRVAL1, CRVAL2, CD1_1, CD1_2, CD2_1, CD2_2 } = solve;
  return {
    CRPIX1: CRPIX1 * scale,
    CRPIX2: CRPIX2 * scale,
    CRVAL1,
    CRVAL2,
    CD1_1: CD1_1 / scale,
    CD1_2: CD1_2 / scale,
    CD2_1: CD2_1 / scale,
    CD2_2: CD2_2 / scale,
  };
}

/** A plate solve in the pixels of a photograph file of this size. */
export const solveOn = (solve: MeasuredSolve, file: Size) =>
  scaledSolve(solve, scaleOf(measuredSize(solve, file), file));

/** An outline on a photograph `scale` times as large. */
export const scaledOutline = (
  { x, y, width, height, angle }: TracedOutline,
  scale: number,
): TracedOutline => ({
  x: x * scale,
  y: y * scale,
  width: width * scale,
  height: height * scale,
  ...(angle !== undefined && { angle }),
});

interface Measured {
  image: Size;
  "plate-solve"?: MeasuredSolve;
  object?: {
    outline?: TracedOutline;
    others?: { outline?: TracedOutline }[];
  };
  "worth-finding"?: { outline?: TracedOutline }[];
}

/**
 * An image entry's plate solve and outlines in its photograph file's pixels,
 * and how many of those pixels each measured one spans. The solve then says
 * it was measured at the file's size, so scaling it again changes nothing.
 */
export function inFilePixels<T extends Measured>(
  data: T,
): { data: T; scale: number } {
  const solve = data["plate-solve"];
  const file = { width: data.image.width, height: data.image.height };
  const scale = scaleOf(measuredSize(solve, file), file);
  if (scale === 1) return { data, scale };
  const outline = (traced?: TracedOutline) =>
    traced && scaledOutline(traced, scale);
  const object = data.object && {
    ...data.object,
    outline: outline(data.object.outline),
    others: data.object.others?.map((other) => ({
      ...other,
      outline: outline(other.outline),
    })),
  };
  return {
    data: {
      ...data,
      "plate-solve": solve && {
        ...scaledSolve(solve, scale),
        NAXIS1: file.width,
        NAXIS2: file.height,
      },
      object,
      "worth-finding": data["worth-finding"]?.map((pick) => ({
        ...pick,
        outline: outline(pick.outline),
      })),
    },
    scale,
  };
}
