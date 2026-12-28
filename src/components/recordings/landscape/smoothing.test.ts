import { expect, it } from "vitest";
import { averaged, smoothed, thinned } from "./smoothing";

const chirp = { columns: 9, rows: 9, values: new Uint8Array(81) };
chirp.values[4 * 9 + 4] = 200;

const rowOf = (values: ArrayLike<number>, row: number) =>
  Array.from(values).slice(row * 9, (row + 1) * 9);

it("rounds a short sound into a hill at its full height", () => {
  const { values } = smoothed(chirp, { columns: 2, rows: 2 });
  const middle = rowOf(values, 4);
  expect(middle[4]).toBe(200);
  expect(middle[2]).toBeGreaterThan(0);
  expect(middle[2]).toBeLessThan(200);
  expect(middle[2]).toBe(middle[6]);
});

it("changes nothing with no reach", () => {
  const { values } = smoothed(chirp, { columns: 0, rows: 0 });
  expect(Array.from(values)).toEqual(Array.from(chirp.values));
});

it("widens a sound a little more with each fraction of a column", () => {
  const besideWith = (columns: number) =>
    rowOf(smoothed(chirp, { columns, rows: 0 }).values, 4)[3];
  expect(besideWith(0.5)).toBeGreaterThan(besideWith(0.25));
  expect(besideWith(1)).toBeGreaterThan(besideWith(0.5));
});

it("averages a short sound almost away, so it stands out from the average", () => {
  const { values } = averaged(chirp, { columns: 2, rows: 2 });
  expect(rowOf(values, 4)[4]).toBeGreaterThan(0);
  expect(rowOf(values, 4)[4]).toBeLessThan(50);
});

it("keeps a short sound at its full height when most columns are left out", () => {
  const { columns, values } = thinned(chirp, 4);
  expect(columns).toBe(3);
  expect(values[4 * 3 + 1]).toBe(200);
});
