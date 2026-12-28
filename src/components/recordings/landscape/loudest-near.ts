/** Finds the top of a sound near a time and a frequency. */
import type { Loudness } from "./loudness";

/** A time in seconds, and a frequency as a share of the way across the landscape. */
export interface SoundPoint {
  time: number;
  frequency: number;
}

/** The loudest point no farther than `reach` from another, and how loud it is, from 0 to 1. */
export function loudestNear(
  { columns, rows, columnsPerSecond, values }: Loudness,
  { time, frequency }: SoundPoint,
  reach: SoundPoint,
) {
  const nearby = (at: number, within: number, count: number) => {
    const inGrid = (i: number) => Math.min(count - 1, Math.max(0, i));
    // Always at least the one the point is in.
    const first = Math.min(Math.floor(at), Math.ceil(at - within - 0.5));
    const last = Math.max(Math.floor(at), Math.floor(at + within - 0.5));
    return [inGrid(first), inGrid(last)];
  };
  const [firstColumn, lastColumn] = nearby(
    time * columnsPerSecond,
    reach.time * columnsPerSecond,
    columns,
  );
  const [firstRow, lastRow] = nearby(
    (1 - frequency) * rows,
    reach.frequency * rows,
    rows,
  );
  let loudest = { row: firstRow, column: firstColumn, value: -1 };
  for (let row = firstRow; row <= lastRow; row++) {
    for (let column = firstColumn; column <= lastColumn; column++) {
      const value = values[row * columns + column];
      if (value > loudest.value) loudest = { row, column, value };
    }
  }
  return {
    time: (loudest.column + 0.5) / columnsPerSecond,
    frequency: 1 - (loudest.row + 0.5) / rows,
    loudness: loudest.value / 255,
  };
}
