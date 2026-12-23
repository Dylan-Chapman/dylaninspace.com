import { expect, it } from "vitest";
import type { Loudness } from "./loudness";
import { momentTip, ridgesEnd, stillLandscape } from "./still-landscape";

const SECONDS = 10;
const SHAPE = { width: 200, height: 160, softness: 0.6, nameRoom: 0.25 };
const [COLUMNS, ROWS] = [100, 100];

interface Sound {
  /** In seconds. */
  at: number;
  /** Its middle and half its width, as shares of the frequencies shown. */
  frequency: number;
  reach: number;
  loud: number;
}

/** A recording that is silent but for some sounds. */
function recordingOf(sounds: Sound[]) {
  const values = new Uint8Array(COLUMNS * ROWS);
  for (const { at, frequency, reach, loud } of sounds) {
    const column = Math.round((at / SECONDS) * COLUMNS);
    const row = Math.round((1 - frequency) * ROWS);
    for (let r = row - reach * ROWS; r <= row + reach * ROWS; r++)
      values[r * COLUMNS + column] = loud * 255;
  }
  const loudness: Loudness = {
    columns: COLUMNS,
    rows: ROWS,
    columnsPerSecond: COLUMNS / SECONDS,
    values,
  };
  return loudness;
}

/** The brightest pixel within a few of a place in the drawing. */
function lightNear(
  light: Uint8Array,
  { left, top }: { left: number; top: number },
) {
  let brightest = 0;
  for (let y = -3; y <= 3; y++) {
    for (let x = -3; x <= 3; x++) {
      const row = Math.round(top * SHAPE.height) + y;
      const column = Math.round(left * SHAPE.width) + x;
      brightest = Math.max(brightest, light[row * SHAPE.width + column]);
    }
  }
  return brightest;
}

const early = { at: 5, frequency: 0.5, reach: 0.03, loud: 0.5 };
const later = { at: 6, frequency: 0.5, reach: 0.15, loud: 1 };

it("draws a sound as a bright ridge, where its moment's name points", () => {
  const recording = recordingOf([early]);
  const tip = momentTip(recording, SECONDS, { at: 4.8 }, SHAPE);
  const ridge = lightNear(stillLandscape(recording, SECONDS, SHAPE, true), tip);
  const silence = lightNear(
    stillLandscape(recordingOf([]), SECONDS, SHAPE, true),
    tip,
  );
  expect(ridge).toBeGreaterThan(2 * silence);
});

it("hides a ridge behind a taller one nearer the front", () => {
  const tip = momentTip(recordingOf([early]), SECONDS, { at: 4.8 }, SHAPE);
  const shown = stillLandscape(recordingOf([early]), SECONDS, SHAPE, true);
  const hidden = stillLandscape(
    recordingOf([early, later]),
    SECONDS,
    SHAPE,
    true,
  );
  expect(lightNear(hidden, tip)).toBeLessThan(lightNear(shown, tip) / 2);
});

it("leaves the sky above the landscape empty", () => {
  const light = stillLandscape(recordingOf([early]), SECONDS, SHAPE, true);
  expect(Math.max(...light.subarray(0, SHAPE.width * 5))).toBe(0);
});

it("finds where the highest ridge ends, even one no moment points to", () => {
  const recording = recordingOf([early, later]);
  const named = momentTip(recording, SECONDS, { at: 4 }, SHAPE);
  const tallest = momentTip(recording, SECONDS, { at: 5.5 }, SHAPE);
  const end = ridgesEnd(recording, SECONDS, SHAPE);
  expect(end).toBeCloseTo(tallest.top, 1);
  expect(end).toBeLessThan(named.top);
});
