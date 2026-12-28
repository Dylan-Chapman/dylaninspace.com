import { expect, it } from "vitest";
import { outlineWidthIn } from "./outline-width";

it("keeps the outline's full width in a large view, and never widens it", () => {
  expect(outlineWidthIn(1400, 2.5)).toBe(2.5);
  expect(outlineWidthIn(2600, 2.5)).toBe(2.5);
});

it("narrows it in smaller views, but not until it disappears", () => {
  expect(outlineWidthIn(1024, 2.5)).toBeCloseTo(2.14, 2);
  expect(outlineWidthIn(375, 2.5)).toBeCloseTo(1.75, 2);
  expect(outlineWidthIn(200, 2.5)).toBeCloseTo(1.75, 2);
});
