import { expect, it } from "vitest";
import { RISE_SECONDS, risenAt } from "./rise";

const whole = { edge: 100, span: 100, running: 0 };
const closeIn = { edge: 50, span: 9, running: 1 };

it("starts and ends a whole recording on the ground", () => {
  expect(risenAt(0, whole)).toBe(0);
  expect(risenAt(100, whole)).toBe(0);
});

it("keeps the rest of a whole recording at its full height", () => {
  expect(risenAt(3, whole)).toBe(1);
  expect(risenAt(50, whole)).toBe(1);
  expect(risenAt(97, whole)).toBe(1);
});

it("slopes over the same share of a long recording as of a short one", () => {
  const long = { edge: 1000, span: 1000, running: 0 };
  expect(risenAt(995, long)).toBeCloseTo(risenAt(99.5, whole));
});

it("raises each new sound as it arrives close in", () => {
  expect(risenAt(50, closeIn)).toBe(0);
  expect(risenAt(50 - RISE_SECONDS, closeIn)).toBe(1);
});

it("keeps a recording's first sounds at their full height close in", () => {
  expect(risenAt(0, { ...closeIn, edge: 5 })).toBe(1);
});

it("stays on the ground at the front edge while the view closes in", () => {
  expect(risenAt(70, { edge: 70, span: 40, running: 0.5 })).toBe(0);
});
