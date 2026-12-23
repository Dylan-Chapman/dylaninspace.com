import { describe, expect, it } from "vitest";
import { heightOfFrequency } from "../../src/utils/frequency-scale";
import { spectrogram, type Grid } from "./spectrogram";

const RATE = 44_100;
const SIZE = { columns: 40, rows: 50 };

/** Two seconds of silence, with a tone from one time to another. */
function tone(hertz: number, from = 0, to = 2) {
  return Float32Array.from({ length: 2 * RATE }, (_, i) => {
    const time = i / RATE;
    return time >= from && time < to ? Math.sin(2 * Math.PI * hertz * time) : 0;
  });
}

const at = ({ power, columns }: Grid, column: number, row: number) =>
  power[row * columns + column];

function strongestRow(grid: Grid, column: number) {
  const powers = Array.from({ length: grid.rows }, (_, row) =>
    at(grid, column, row),
  );
  return powers.indexOf(Math.max(...powers));
}

const rowOf = (hertz: number) =>
  Math.floor((1 - heightOfFrequency(hertz)) * SIZE.rows);

describe("a spectrogram", () => {
  it.each([200, 1000, 4000, 12_000])(
    "puts a tone of %i Hz at that frequency's height",
    (hertz) => {
      const grid = spectrogram(tone(hertz), RATE, SIZE);
      expect(Math.abs(strongestRow(grid, 20) - rowOf(hertz))).toBeLessThan(2);
    },
  );

  it("shows a sound in the columns for when it was made", () => {
    const grid = spectrogram(tone(3000, 1, 1.5), RATE, SIZE);
    const row = rowOf(3000);
    const during = at(grid, 25, row);
    expect(at(grid, 10, row)).toBeLessThan(during / 1000);
    expect(at(grid, 35, row)).toBeLessThan(during / 1000);
  });

  it("covers a recording shorter than one measurement", () => {
    const { power } = spectrogram(tone(3000).slice(0, 500), RATE, SIZE);
    expect(power.every(Number.isFinite)).toBe(true);
  });

  it("has nothing above the highest frequency a low sample rate can hold", () => {
    const grid = spectrogram(tone(1000).slice(0, 16_000), 16_000, SIZE);
    expect(at(grid, 20, rowOf(12_000))).toBe(0);
  });
});
