/** The file of stars the side view draws once the reader turns it: how the photograph shows its stars, then each star's place, brightness and color. */
import type { PhotographedStar } from "@/utils/stars";

/** A star the side view draws, `at` its share of the way along the axis. */
export interface SideStar {
  /** Where the star is on the photograph, in its pixels. */
  x: number;
  y: number;
  at: number;
  magnitude: number;
  /** Gaia's blue minus red magnitude (BP − RP), in thousandths. */
  color: number;
}

const HEADER = 2;
const PER_STAR = 5;

export function sideStarsFile(
  stars: SideStar[],
  photographed: PhotographedStar,
) {
  const file = new Float32Array(HEADER + stars.length * PER_STAR);
  file.set([photographed.peak, photographed.spread]);
  stars.forEach(({ x, y, at, magnitude, color }, i) =>
    file.set([x, y, at, magnitude, color], HEADER + i * PER_STAR),
  );
  return file;
}

export function readSideStars(buffer: ArrayBuffer) {
  const file = new Float32Array(buffer);
  const [peak, spread] = file;
  const stars: SideStar[] = [];
  for (let i = HEADER; i < file.length; i += PER_STAR) {
    const [x, y, at, magnitude, color] = file.subarray(i, i + PER_STAR);
    stars.push({ x, y, at, magnitude, color });
  }
  return { photographed: { peak, spread }, stars };
}
