import { expect, it } from "vitest";
import type { Loudness } from "./loudness";
import { loudestNear } from "./loudest-near";

const ROWS = 200;
const REACH = { time: 0.2, frequency: 0.05 };

/** Ten seconds with a sound at each time, in seconds, and frequency, as a share of those shown. */
function sounds(...all: { time: number; frequency: number; value: number }[]) {
  const loudness: Loudness = {
    columns: 500,
    rows: ROWS,
    columnsPerSecond: 50,
    values: new Uint8Array(500 * ROWS),
  };
  for (const { time, frequency, value } of all) {
    const row = Math.floor((1 - frequency) * ROWS);
    loudness.values[row * 500 + Math.floor(time * 50)] = value;
  }
  return loudness;
}

const chirp = { time: 4.41, frequency: 0.6, value: 180 };

it("finds the top of a sound a little way from the point", () => {
  const top = loudestNear(sounds(chirp), { time: 4.3, frequency: 0.63 }, REACH);
  expect(top.time).toBeCloseTo(4.41);
  expect(top.frequency).toBeCloseTo(0.6, 2);
  expect(top.loudness).toBeCloseTo(180 / 255);
});

it("leaves out louder sounds farther away in time or frequency", () => {
  const later = { ...chirp, time: 4.81, value: 250 };
  const wind = { ...chirp, frequency: 0.1, value: 250 };
  const top = loudestNear(sounds(chirp, later, wind), chirp, REACH);
  expect(top.loudness).toBeCloseTo(180 / 255);
});

it("stays at the point when it reaches no farther", () => {
  const louder = { ...chirp, time: 4.43, value: 250 };
  const none = { time: 0, frequency: 0 };
  const top = loudestNear(sounds(chirp, louder), chirp, none);
  expect(top.loudness).toBeCloseTo(180 / 255);
});

it("works at the recording's ends", () => {
  const top = loudestNear(sounds(), { time: 10, frequency: 0 }, REACH);
  expect(top.time).toBeLessThanOrEqual(10);
  expect(top.loudness).toBe(0);
});
