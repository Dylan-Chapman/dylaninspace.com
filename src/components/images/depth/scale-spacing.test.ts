import { describe, expect, it } from "vitest";
import { FURTHEST } from "@/utils/stars";
import { scaleSpacing } from "./scale-spacing";
import { travelFor } from "./travel";

describe("the scale toward a nebula", () => {
  // The Rosette Nebula, about 4,600 light-years from Earth.
  const nebula = 4600;
  const scale = scaleSpacing(nebula, travelFor(nebula));

  it("runs in even light-years, a little past the photograph", () => {
    expect(scale.at(0)).toBe(0);
    expect(scale.at(1150)).toBeCloseTo(0.2, 9);
    expect(scale.photograph).toBeCloseTo(0.8, 9);
    expect(scale.at(scale.furthest)).toBeCloseTo(1, 9);
  });

  it("stops the slider short of the photograph", () => {
    expect(scale.reach).toBeLessThan(scale.photograph);
  });

  it("has no break", () => {
    expect(scale.starsEnd).toBeUndefined();
  });

  it("turns a place on the scale into a distance, and back", () => {
    for (const lightYears of [0, 12, 2600, 5750]) {
      expect(scale.lightYearsAt(scale.at(lightYears))).toBeCloseTo(
        lightYears,
        6,
      );
    }
  });
});

describe("the scale toward a galaxy", () => {
  // The Pinwheel Galaxy, about 21 million light-years from Earth.
  const galaxy = 21_000_000;
  const scale = scaleSpacing(galaxy, travelFor(galaxy));

  it("gives the stars a part of their own, ending in a break", () => {
    expect(scale.starsEnd).toBeCloseTo(0.4, 9);
    expect(scale.at(FURTHEST)).toBeCloseTo(0.4, 9);
    expect(scale.at(FURTHEST / 2)).toBeCloseTo(0.2, 9);
  });

  it("runs on past the break in larger even light-years, a little past the photograph", () => {
    const half = scale.at((FURTHEST + scale.furthest) / 2);
    expect(half).toBeCloseTo(0.7, 9);
    expect(scale.photograph).toBeGreaterThan(scale.reach);
    expect(scale.photograph).toBeLessThan(1);
  });

  it("turns a place on the scale into a distance, and back", () => {
    for (const lightYears of [0, 5000, FURTHEST, 1e6, 2e7]) {
      expect(scale.lightYearsAt(scale.at(lightYears))).toBeCloseTo(
        lightYears,
        3,
      );
    }
  });
});
