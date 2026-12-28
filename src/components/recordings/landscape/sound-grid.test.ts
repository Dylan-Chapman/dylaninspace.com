import { expect, it } from "vitest";
import type { Loudness } from "./loudness";
import {
  drawnLoudness,
  roundedLoudness,
  soundGrid,
  soundIn,
} from "./sound-grid";

const [COLUMNS, ROWS] = [400, 100];
/** Twenty seconds, silent but for one short sound in the middle. */
const chirp: Loudness = {
  columns: COLUMNS,
  rows: ROWS,
  columnsPerSecond: 20,
  values: new Uint8Array(COLUMNS * ROWS),
};
chirp.values[50 * COLUMNS + 200] = 255;
const at = { time: 10, frequency: 0.495 };
const rounded = roundedLoudness(chirp);

it("says how loud a sound is drawn, as the landscape's grid has it", () => {
  const drawn = drawnLoudness(rounded, at);
  expect(drawn).toBeGreaterThan(0.5);
  expect(drawn).toBeCloseTo(
    soundIn(soundGrid(rounded, 1), at.frequency, at.time),
  );
});

it("puts how loud it is around a sound beside it", () => {
  const grid = soundGrid(rounded, 1);
  const around = soundIn(grid, at.frequency, at.time, 1);
  expect(around).toBeGreaterThan(0);
  expect(around).toBeLessThan(0.2);
});

it("holds the edge's value past the edge", () => {
  expect(drawnLoudness(rounded, { time: 99, frequency: 2 })).toBe(0);
});
