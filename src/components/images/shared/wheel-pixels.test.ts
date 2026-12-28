import { expect, it } from "vitest";
import { wheelPixels } from "./wheel-pixels";

it("counts pixels as they are, a line as 16 pixels and a page as the page's own size", () => {
  expect(wheelPixels({ deltaY: -100, deltaMode: 0 }, 800)).toBe(-100);
  expect(wheelPixels({ deltaY: 3, deltaMode: 1 }, 800)).toBe(48);
  expect(wheelPixels({ deltaY: 1, deltaMode: 2 }, 800)).toBe(800);
});
