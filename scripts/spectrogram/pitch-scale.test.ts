import { expect, it } from "vitest";
import {
  heightOfPitch,
  HIGHEST_HERTZ,
  LOWEST_HERTZ,
  pitchAtHeight,
} from "./pitch-scale";

it("runs from the lowest pitch at the bottom to the highest at the top", () => {
  expect(heightOfPitch(LOWEST_HERTZ)).toBeCloseTo(0);
  expect(heightOfPitch(HIGHEST_HERTZ)).toBeCloseTo(1);
});

it("gives back the pitch at a height", () => {
  expect(pitchAtHeight(heightOfPitch(3000))).toBeCloseTo(3000);
});

it("gives most birdsong, from 1 to 8 kHz, about half of the height", () => {
  const share = heightOfPitch(8000) - heightOfPitch(1000);
  expect(share).toBeGreaterThan(0.45);
  expect(share).toBeLessThan(0.65);
});
