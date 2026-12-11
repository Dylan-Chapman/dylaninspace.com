import { describe, expect, it } from "vitest";
import { isInside, outlinePath, radiusToward, type Outline } from "./outline";

// Twice as long as it is wide, lying along the x axis.
const lying: Outline = { x: 100, y: 50, rx: 20, ry: 10, rotation: 0 };
// The same, turned a quarter turn to stand along the y axis.
const standing: Outline = { ...lying, rotation: Math.PI / 2 };

describe("pointing inside an outline", () => {
  it("is inside along its longest extent but outside across it at the same distance", () => {
    expect(isInside(lying, [118, 50])).toBe(true);
    expect(isInside(lying, [100, 68])).toBe(false);
  });

  it("follows the outline's turn", () => {
    expect(isInside(standing, [100, 68])).toBe(true);
    expect(isInside(standing, [118, 50])).toBe(false);
  });

  it("reaches a few pixels past the edge when asked", () => {
    expect(isInside(lying, [123, 50])).toBe(false);
    expect(isInside(lying, [123, 50], 4)).toBe(true);
  });
});

describe("how far the edge is toward a direction", () => {
  it("is the half-extent along each axis", () => {
    expect(radiusToward(lying, 0)).toBeCloseTo(20);
    expect(radiusToward(lying, Math.PI / 2)).toBeCloseTo(10);
    expect(radiusToward(standing, Math.PI / 2)).toBeCloseTo(20);
  });

  it("is between them on a diagonal", () => {
    const diagonal = radiusToward(lying, Math.PI / 4);
    expect(diagonal).toBeGreaterThan(10);
    expect(diagonal).toBeLessThan(20);
  });
});

it("draws the outline as two half-ellipses from one end of its longest extent", () => {
  expect(outlinePath(lying)).toBe("M80 50a20 10 0 1 0 40 0a20 10 0 1 0 -40 0");
});
