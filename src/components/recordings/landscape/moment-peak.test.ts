import { expect, it } from "vitest";
import { frequencyAtHeight, heightOfFrequency } from "@/utils/frequency-scale";
import type { Loudness } from "./loudness";
import { peakAfter } from "./moment-peak";

const ROWS = 200;

/** Ten seconds with a sound at each time, in seconds, and frequency, in hertz. */
function sounds(...all: { at: number; hertz: number; value: number }[]) {
  const loudness: Loudness = {
    columns: 500,
    rows: ROWS,
    columnsPerSecond: 50,
    values: new Uint8Array(500 * ROWS),
  };
  for (const { at, hertz, value } of all) {
    const row = Math.floor((1 - heightOfFrequency(hertz)) * ROWS);
    loudness.values[row * 500 + at * 50] = value;
  }
  return loudness;
}

const chirp = { at: 4.4, hertz: 3000, value: 180 };
const wind = { at: 4.5, hertz: 120, value: 250 };
const owl = { at: 4.2, hertz: 300, value: 90 };

it("finds the loudest sound just after the time, over louder wind", () => {
  const peak = peakAfter(sounds(chirp, wind), 4);
  expect(peak.time).toBeCloseTo(4.4);
  expect(frequencyAtHeight(peak.frequency)).toBeGreaterThan(2900);
  expect(frequencyAtHeight(peak.frequency)).toBeLessThan(3100);
  expect(peak.loudness).toBeCloseTo(180 / 255);
});

it("finds a low, quiet sound when it's told the frequency", () => {
  expect(peakAfter(sounds(chirp, wind, owl), 4, 300).time).toBeCloseTo(4.2);
});

it("leaves out sounds that come later", () => {
  expect(peakAfter(sounds({ ...chirp, at: 6 }), 4).loudness).toBe(0);
});
