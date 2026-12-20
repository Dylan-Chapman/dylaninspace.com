/** The file of stars the side view draws once the reader turns it: how the photograph shows its stars, then each star's place, brightness and color. */
import type { PhotographedStar } from "@/utils/stars";

/** A star the side view draws, `at` its share of the way along the axis. */
export interface SideStar {
  /** Where the star is on the photograph, in its pixels. */
  x: number;
  y: number;
  at: number;
  /** Gaia's G magnitude, which the file keeps to a thousandth. */
  magnitude: number;
  /** Gaia's blue minus red magnitude (BP − RP), in thousandths. */
  color: number;
}

// The header holds the photographed stars' peak and spread, then the size of
// one step of x and of y. Each star takes five 16-bit numbers: x and y in
// those steps, its place along the axis in 65,535ths, and its magnitude and
// color in thousandths, which is how the star data gives them. That's half
// the size of 32-bit floats, and still places each star within a tenth of a
// pixel on a photograph 6,000 pixels across.
const HEADER = 16;
const PER_STAR = 10;
const STEPS = 65535;

const step = (values: number[]) => Math.max(...values, 1) / STEPS;
const clamped = (value: number, least: number, most: number) =>
  Math.min(Math.max(Math.round(value), least), most);

export function sideStarsFile(
  stars: SideStar[],
  photographed: PhotographedStar,
) {
  const xStep = Math.fround(step(stars.map(({ x }) => x)));
  const yStep = Math.fround(step(stars.map(({ y }) => y)));
  const file = new DataView(new ArrayBuffer(HEADER + stars.length * PER_STAR));
  [photographed.peak, photographed.spread, xStep, yStep].forEach((value, i) =>
    file.setFloat32(i * 4, value, true),
  );
  stars.forEach(({ x, y, at, magnitude, color }, i) => {
    const start = HEADER + i * PER_STAR;
    file.setUint16(start, clamped(x / xStep, 0, STEPS), true);
    file.setUint16(start + 2, clamped(y / yStep, 0, STEPS), true);
    file.setUint16(start + 4, clamped(at * STEPS, 0, STEPS), true);
    file.setInt16(start + 6, clamped(magnitude * 1000, -32768, 32767), true);
    file.setInt16(start + 8, clamped(color, -32768, 32767), true);
  });
  return new Uint8Array(file.buffer);
}

export function readSideStars(buffer: ArrayBuffer) {
  const file = new DataView(buffer);
  const [peak, spread, xStep, yStep] = [0, 1, 2, 3].map((i) =>
    file.getFloat32(i * 4, true),
  );
  const stars: SideStar[] = [];
  for (let start = HEADER; start < file.byteLength; start += PER_STAR) {
    stars.push({
      x: file.getUint16(start, true) * xStep,
      y: file.getUint16(start + 2, true) * yStep,
      at: file.getUint16(start + 4, true) / STEPS,
      magnitude: file.getInt16(start + 6, true) / 1000,
      color: file.getInt16(start + 8, true),
    });
  }
  return { photographed: { peak, spread }, stars };
}
