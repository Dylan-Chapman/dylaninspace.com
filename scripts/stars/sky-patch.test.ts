import { describe, expect, it } from "vitest";
import { skyToPixel, type PlateSolve } from "../../src/utils/stars.ts";
import { degreesApart, isInside, skyPatch } from "./sky-patch.ts";

// A photograph 3,000 by 2,000 pixels at 2 arcseconds a pixel, with north up.
const solve: PlateSolve = {
  CRPIX1: 1500,
  CRPIX2: 1000,
  CRVAL1: 97.98,
  CRVAL2: 4.95,
  CD1_1: -2 / 3600,
  CD1_2: 0,
  CD2_1: 0,
  CD2_2: -2 / 3600,
};

describe("skyPatch", () => {
  const patch = skyPatch(solve, 3000, 2000);

  it("reaches a twentieth of the photograph's width and height past each edge", () => {
    expect(patch).toMatchObject({
      left: -150,
      right: 3150,
      top: -100,
      bottom: 2100,
    });
  });

  it("puts its corners where the plate solve puts the patch's corners", () => {
    const pixels = patch.corners.map(([ra, dec]) => skyToPixel(solve, ra, dec));
    const expected = [
      [-150, -100],
      [3150, -100],
      [3150, 2100],
      [-150, 2100],
    ];
    pixels.forEach(([x, y], i) => {
      expect(x).toBeCloseTo(expected[i][0], 6);
      expect(y).toBeCloseTo(expected[i][1], 6);
    });
  });

  it("is centered on the photograph's middle, with a circle reaching its corners", () => {
    expect(patch.centerRa).toBeCloseTo(97.98, 9);
    expect(patch.centerDec).toBeCloseTo(4.95, 9);
    // About half the patch's diagonal, 3,300 by 2,200 pixels of 2 arcseconds.
    expect(patch.radius).toBeCloseTo(Math.hypot(1650, 1100) / 1800, 3);
    for (const [ra, dec] of patch.corners) {
      expect(degreesApart(97.98, 4.95, ra, dec)).toBeLessThanOrEqual(
        patch.radius,
      );
    }
  });

  it("contains a point in the margin but not one past it", () => {
    expect(isInside(patch, -150, 2100)).toBe(true);
    expect(isInside(patch, -151, 1000)).toBe(false);
    expect(isInside(patch, 1500, 2101)).toBe(false);
  });
});

describe("degreesApart", () => {
  it("measures along a meridian as the difference in declination", () => {
    expect(degreesApart(98, 4, 98, 5)).toBeCloseTo(1, 12);
  });

  it("measures less than the difference in right ascension away from the equator", () => {
    expect(degreesApart(98, 60, 99, 60)).toBeCloseTo(0.5, 2);
  });
});
