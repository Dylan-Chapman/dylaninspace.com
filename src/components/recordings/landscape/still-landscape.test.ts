import { expect, it } from "vitest";
import type { Loudness } from "./loudness";
import { placeIn, stillLandscape } from "./still-landscape";
import { endsAt, heightOf } from "./surface";

const SECONDS = 10;
const SHAPE = { width: 200, height: 160, softness: 0.6 };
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

/** Where the top of a sound's ridge is in the drawing. */
const topOf = ({ at, frequency, loud }: Sound) =>
  placeIn(SHAPE)([
    frequency * 2 - 1,
    heightOf(loud) * endsAt(frequency),
    (at / SECONDS) * 2 - 1,
  ]);

const draw = (...sounds: Sound[]) =>
  stillLandscape(recordingOf(sounds), SECONDS, SHAPE);

it("draws a sound as a bright ridge", () => {
  const top = topOf(early);
  expect(lightNear(draw(early), top)).toBeGreaterThan(
    2 * lightNear(draw(), top),
  );
});

it("hides a ridge behind a taller one nearer the front", () => {
  const top = topOf(early);
  expect(lightNear(draw(early, later), top)).toBeLessThan(
    lightNear(draw(early), top) / 2,
  );
});

it("leaves the sky above the landscape empty", () => {
  expect(Math.max(...draw(early).subarray(0, SHAPE.width * 5))).toBe(0);
});
