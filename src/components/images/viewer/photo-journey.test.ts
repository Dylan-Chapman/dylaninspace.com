import { describe, expect, it } from "vitest";
import { journeyMs, lookAt, type Seen } from "./photo-journey";

const limits = { fit: 0.125, actual: 1, closest: 5 };
const stage = { width: 1000, height: 800 };
const scaleOf = (...seen: Seen[]) => lookAt(seen, limits, stage).scale;

describe("lookAt", () => {
  it("looks six times closer at one star than at the whole photograph", () => {
    expect(lookAt([{ x: 300, y: 200 }], limits, stage)).toEqual({
      x: 300,
      y: 200,
      scale: 0.75,
    });
  });

  it("stops at twice the actual size of a small photograph", () => {
    const small = { fit: 0.5, actual: 1, closest: 5 };
    expect(lookAt([{ x: 0, y: 0 }], small, stage).scale).toBe(2);
  });

  it("fills half the stage with an object, however large or small", () => {
    expect(scaleOf({ x: 0, y: 0, width: 1600, height: 900 })).toBe(0.25);
    expect(scaleOf({ x: 0, y: 0, width: 100, height: 200 })).toBe(2);
    expect(scaleOf({ x: 0, y: 0, width: 4, height: 4 })).toBe(limits.closest);
  });

  it("keeps both stars of a pair that's far apart in view", () => {
    expect(scaleOf({ x: 0, y: 0 }, { x: 1600, y: 0 })).toBe(0.25);
  });

  it("looks between a pair, closer the closer together they are", () => {
    const pair = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
    ];
    expect(lookAt(pair, limits, stage)).toEqual({ x: 150, y: 100, scale: 1.1 });
  });

  it("never looks closer than the photograph zooms", () => {
    const touching = [
      { x: 100, y: 100 },
      { x: 101, y: 100 },
    ];
    expect(scaleOf(...touching)).toBe(5);
  });
});

it("takes longer to go farther, but never more than four seconds, and no time to go nowhere", () => {
  expect([0, 0.5, 2, 9].map(journeyMs)).toEqual([0, 1000, 2800, 4000]);
});
