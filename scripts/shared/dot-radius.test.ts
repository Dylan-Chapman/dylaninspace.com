import { expect, it } from "vitest";
import { dotRadius } from "./dot-radius.ts";

const solveAt = (arcsecondsPerPixel: number) => ({
  CRPIX1: 0,
  CRPIX2: 0,
  CRVAL1: 210,
  CRVAL2: 54,
  CD1_1: -arcsecondsPerPixel / 3600,
  CD1_2: 0,
  CD2_1: 0,
  CD2_2: -arcsecondsPerPixel / 3600,
});

it("looks as far on the sky however detailed the photograph is", () => {
  expect(dotRadius(solveAt(2.8))).toBeCloseTo(2);
  expect(dotRadius(solveAt(1.4))).toBeCloseTo(4);
});

it("never looks at less than the pixels around the place", () => {
  expect(dotRadius(solveAt(10))).toBe(1.5);
});
