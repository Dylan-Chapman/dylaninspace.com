/** Finds the sound a moment points to, so its name can have a line down to it. */
import { heightOfFrequency } from "@/utils/frequency-scale";
import type { Loudness } from "./loudness";

const SEARCHED_SECONDS = 1.2;
// Without a frequency to look near, the lowest are left out, where wind is
// often louder than the sound a moment is about.
const LOWEST_SEARCHED = 0.12;
// How far from a moment's own frequency its sound can be, as a share of the
// landscape's width.
const NEAR = 0.05;

/** The loudest sound just after a time, near a frequency if it's given in hertz: when it is, and its frequency and loudness from 0 to 1. */
export function peakAfter(
  { columns, rows, columnsPerSecond, values }: Loudness,
  time: number,
  hertz?: number,
) {
  const near = hertz === undefined ? undefined : heightOfFrequency(hertz);
  const [low, high] =
    near === undefined ? [LOWEST_SEARCHED, 1] : [near - NEAR, near + NEAR];
  const firstRow = Math.max(0, Math.floor((1 - high) * rows));
  const endRow = Math.min(rows, Math.ceil((1 - low) * rows));
  const first = Math.min(columns - 1, Math.floor(time * columnsPerSecond));
  const end = Math.min(
    columns,
    first + Math.ceil(SEARCHED_SECONDS * columnsPerSecond),
  );
  let loudest = { row: firstRow, column: first, value: -1 };
  for (let row = firstRow; row < endRow; row++) {
    for (let column = first; column < end; column++) {
      const value = values[row * columns + column];
      if (value > loudest.value) loudest = { row, column, value };
    }
  }
  return {
    time: loudest.column / columnsPerSecond,
    frequency: 1 - loudest.row / rows,
    loudness: loudest.value / 255,
  };
}
