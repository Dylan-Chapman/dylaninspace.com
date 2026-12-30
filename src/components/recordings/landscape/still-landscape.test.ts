import { expect, it } from "vitest";
import type { Loudness } from "./loudness";
import { onScreen } from "./camera";
import { stillLandscape } from "./still-landscape";
import { stillView } from "./still-surface";
import { endsAt, heightOf } from "./surface";

const SECONDS = 10;
const SHAPE = { width: 200, height: 160, shownWidth: 200 };
const INK = [1, 0.9, 0.8];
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

/** The most opaque pixel within a few of a place in the drawing. */
function lightNear(
  drawing: Uint8Array,
  { left, top }: { left: number; top: number },
) {
  let brightest = 0;
  for (let y = -3; y <= 3; y++) {
    for (let x = -3; x <= 3; x++) {
      const row = Math.round(top * SHAPE.height) + y;
      const column = Math.round(left * SHAPE.width) + x;
      brightest = Math.max(
        brightest,
        drawing[(row * SHAPE.width + column) * 4 + 3],
      );
    }
  }
  return brightest;
}

const early = { at: 5, frequency: 0.5, reach: 0.03, loud: 0.5 };
const later = { at: 6, frequency: 0.5, reach: 0.15, loud: 1 };

/** Where the top of a sound's ridge is in the drawing. */
function topOf({ at, frequency, loud }: Sound) {
  const { size, camera } = stillView(SHAPE.width / SHAPE.height);
  return onScreen(camera, [
    (frequency * 2 - 1) * size[0],
    heightOf(loud) * endsAt(frequency) * size[1],
    ((at / SECONDS) * 2 - 1) * size[2],
  ]);
}

const draw = (...sounds: Sound[]) =>
  stillLandscape(recordingOf(sounds), SECONDS, SHAPE, INK);

it("draws a sound as a bright ridge", () => {
  const top = topOf(early);
  expect(lightNear(draw(early), top)).toBeGreaterThan(
    2 * lightNear(draw(), top),
  );
});

it("hides a ridge behind a taller one nearer the front", () => {
  const top = topOf(early);
  expect(lightNear(draw(early), top)).not.toBe(lightNear(draw(), top));
  expect(lightNear(draw(early, later), top)).toBe(lightNear(draw(later), top));
});

it("brings a sound that lasts to the very end down to the ground", () => {
  const lasting = Array.from({ length: 30 }, (_, i) => ({
    ...later,
    at: SECONDS - (i + 1) / 10,
  }));
  const { left, top } = topOf({ ...later, at: SECONDS, loud: 0 });
  const justAbove = { left, top: top - 3 / SHAPE.height };
  expect(lightNear(draw(...lasting), justAbove)).toBeGreaterThan(20);
});

it("leaves the sky above the landscape empty", () => {
  const rows = draw(early).subarray(0, SHAPE.width * 5 * 4);
  expect(rows.filter((_, i) => i % 4 === 3).every((a) => a === 0)).toBe(true);
});

it("fills silent ground with the background, hiding what's behind it", () => {
  const { left, top } = topOf({ ...early, loud: 0 });
  const [row, column] = [top * SHAPE.height, left * SHAPE.width];
  const ground = (Math.round(row) * SHAPE.width + Math.round(column)) * 4;
  const [blue, opacity] = [ground + 2, ground + 3];
  const background = [0, 0, 0.5];
  const solid = stillLandscape(
    recordingOf([]),
    SECONDS,
    SHAPE,
    INK,
    background,
  );
  const ownLight = draw()[opacity];
  expect(ownLight).toBeLessThan(128);
  expect(solid[opacity]).toBe(255);
  expect(solid[blue]).toBeGreaterThan(ownLight);
  const opacityAbove = 3;
  expect(solid[opacityAbove]).toBe(0);
});

it("shows silent ground clearly, but much fainter than a sound", () => {
  const ground = lightNear(draw(), topOf({ ...early, loud: 0 }));
  expect(ground).toBeGreaterThan(20);
  expect(ground).toBeLessThan(lightNear(draw(early), topOf(early)) / 3);
});

it("draws loud sounds in the ink's color and quiet ones cooler", () => {
  const blueShare = (sound: Sound) => {
    const { left, top } = topOf(sound);
    const [row, column] = [top * SHAPE.height + 3, left * SHAPE.width];
    const pixel = Math.round(row) * SHAPE.width + Math.round(column);
    const [red, , blue] = draw(sound).subarray(pixel * 4);
    return blue / red;
  };
  const wide = { ...early, reach: 0.15 };
  expect(blueShare({ ...wide, loud: 1 })).toBeCloseTo(INK[2] / INK[0], 1);
  expect(blueShare({ ...wide, loud: 0.3 })).toBeGreaterThan(1);
});
