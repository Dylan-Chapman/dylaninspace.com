/** Which smaller copies of a photograph to make, and which copy to load for the detail a view needs. */

/** A copy of a photograph, and the length of its longer side in pixels. */
export interface PhotoFile {
  src: string;
  longest: number;
}

/**
 * The longer side of the smallest copy. The page's own photograph is at most
 * this wide, so the viewer never loads a copy barely sharper than it.
 */
export const SMALLEST_COPY = 2048;
const COPY_SIZES = [SMALLEST_COPY, 4096, 8192];

// A copy less than this much smaller than the full-size file would save too
// little to be worth an extra download on the way to it.
const WORTH_MAKING = 1.25;

/** The longer sides of the copies to make of a photograph whose longer side is `longest` pixels. */
export const smallerCopies = (longest: number) =>
  COPY_SIZES.filter((size) => size * WORTH_MAKING <= longest);

/**
 * The smallest of `files` with at least `needed` pixels on its longer side,
 * or the largest if none has that many. `files` go from smallest to largest.
 */
export const fileFor = (files: PhotoFile[], needed: number) =>
  files.find((file) => file.longest >= needed) ?? files.at(-1)!;
