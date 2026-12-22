import { expect, it } from "vitest";
import {
  heightOfFrequency,
  HIGHEST_HERTZ,
  LOWEST_HERTZ,
  frequencyAtHeight,
} from "./frequency-scale";

it("runs from the lowest frequency at the bottom to the highest at the top", () => {
  expect(heightOfFrequency(LOWEST_HERTZ)).toBeCloseTo(0);
  expect(heightOfFrequency(HIGHEST_HERTZ)).toBeCloseTo(1);
});

it("gives back the frequency at a height", () => {
  expect(frequencyAtHeight(heightOfFrequency(3000))).toBeCloseTo(3000);
});

it("gives most birdsong, from 1 to 8 kHz, about half of the height", () => {
  const share = heightOfFrequency(8000) - heightOfFrequency(1000);
  expect(share).toBeGreaterThan(0.45);
  expect(share).toBeLessThan(0.65);
});
