import { describe, expect, it } from "vitest";
import {
  canPointInside,
  inRadians,
  isInside,
  outlinePath,
  radiusToward,
  ringAround,
  smallestAt,
  type Outline,
} from "./outline";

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

  it("follows the turn of an outline on the photograph, which is in degrees", () => {
    const turned = inRadians({ ...lying, rotation: 90 });
    expect(isInside(turned, [100, 68])).toBe(true);
    expect(isInside(turned, [118, 50])).toBe(false);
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

describe("the ring around an object", () => {
  const object = { x: 300, y: 200, rx: 10, ry: 5, rotation: 90 };

  it("is drawn a few pixels outside the outline as shown, at the middle it's given", () => {
    expect(ringAround(object, { x: 7, y: 8 }, 2)).toEqual({
      x: 7,
      y: 8,
      rx: 24,
      ry: 14,
      rotation: Math.PI / 2,
    });
  });

  it("still goes around an outline too small to see", () => {
    const tiny = ringAround(object, { x: 0, y: 0 }, 0.01);
    expect(tiny.rx).toBe(tiny.ry);
    expect(tiny.rx).toBeGreaterThan(4);
  });
});

describe("which rings are small enough to point inside", () => {
  it("measures a ring against the stage's shorter side", () => {
    const ring = { ...lying, rx: 40, ry: 40 };
    expect(canPointInside(ring, { clientWidth: 1000, clientHeight: 600 })).toBe(
      true,
    );
    expect(canPointInside(ring, { clientWidth: 1000, clientHeight: 500 })).toBe(
      false,
    );
  });
});

describe("finding the outline at a point", () => {
  // Rings up to 70 pixels across can be pointed at inside on this stage.
  const stage = { clientWidth: 1000, clientHeight: 500 };
  const small: Outline = { ...lying, rx: 4, ry: 2 };

  it("finds the smallest of the outlines that hold the point", () => {
    expect(smallestAt([lying, small], [100, 50], 0, stage)).toBe(1);
    expect(smallestAt([small, lying], [100, 50], 0, stage)).toBe(0);
  });

  it("finds a larger outline where the smaller one doesn't reach", () => {
    expect(smallestAt([lying, small], [115, 50], 0, stage)).toBe(0);
  });

  it("finds an outline within reach of the point, and none beyond it", () => {
    expect(smallestAt([lying], [123, 50], 4, stage)).toBe(0);
    expect(smallestAt([lying], [123, 50], 2, stage)).toBe(-1);
  });

  it("finds an outline small on the stage from anywhere inside it", () => {
    expect(
      smallestAt([{ ...lying, rx: 40, ry: 30 }], [100, 50], 0, stage),
    ).toBe(0);
  });

  it("finds no outline too large on the stage, which is chosen by its name", () => {
    expect(
      smallestAt([{ ...lying, rx: 60, ry: 30 }], [100, 50], 0, stage),
    ).toBe(-1);
    expect(
      smallestAt([{ ...lying, rx: 60, ry: 30 }], [100, 50], 0, {
        clientWidth: 2000,
        clientHeight: 1000,
      }),
    ).toBe(0);
  });

  it("skips outlines left out", () => {
    expect(smallestAt([lying, undefined], [100, 50], 0, stage)).toBe(0);
    expect(smallestAt([undefined, lying], [100, 50], 0, stage)).toBe(1);
  });
});
