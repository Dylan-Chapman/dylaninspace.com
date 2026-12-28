import { expect, it } from "vitest";
import { fadedToward, runsAlongTime } from "./line-direction";

const radians = (degrees: number) => (degrees * Math.PI) / 180;

it.each([false, true])(
  "runs along time from either side, and across the frequencies from the front or back, whichever way it ran before",
  (already) => {
    for (const side of [90, -90, 75, 105, 450])
      expect(runsAlongTime(radians(side), already)).toBe(true);
    for (const front of [0, 45, -45, 180, 360])
      expect(runsAlongTime(radians(front), already)).toBe(false);
  },
);

it("keeps its direction when the reader wavers partway around", () => {
  for (const between of [54, 56, 58, -56]) {
    expect(runsAlongTime(radians(between), false)).toBe(false);
    expect(runsAlongTime(radians(between), true)).toBe(true);
  }
});

it("finishes fading in a quarter of a second, either way", () => {
  expect(fadedToward(true, 0, 125)).toBeCloseTo(0.5);
  expect(fadedToward(true, 0.5, 125)).toBe(1);
  expect(fadedToward(false, 1, 250)).toBe(0);
});

it("changes at once for a reader who prefers less motion", () => {
  expect(fadedToward(true, 0, Infinity)).toBe(1);
  expect(fadedToward(false, 1, Infinity)).toBe(0);
});
