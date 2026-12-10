import { describe, expect, it } from "vitest";
import { FURTHEST } from "@/utils/stars";
import { scaleSpacing } from "./scale-spacing";
import { travelFor } from "./travel";

describe("the scale toward a nebula", () => {
  // The Rosette Nebula, about 4,600 light-years from Earth.
  const nebula = 4600;
  const scale = scaleSpacing(nebula, travelFor(nebula, 28_000));

  it("runs in even light-years, a little past the photograph", () => {
    expect(scale.at(0)).toBe(0);
    expect(scale.at(1150)).toBeCloseTo(0.2, 9);
    expect(scale.photograph).toBeCloseTo(0.8, 9);
    expect(scale.at(scale.furthest)).toBeCloseTo(1, 9);
  });

  it("stops the slider short of the photograph", () => {
    expect(scale.reach).toBeLessThan(scale.photograph);
  });

  it("runs only as far as the furthest star when the photograph is nearly as far", () => {
    expect(scaleSpacing(60_000, travelFor(60_000, 28_000)).furthest).toBe(
      FURTHEST,
    );
  });

  it("never breaks", () => {
    expect(scale.breaks).toBe(false);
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
  const starsEnd = 45_000;
  const scale = scaleSpacing(galaxy, travelFor(galaxy, starsEnd));

  it("ends at the galaxy, since no star is as far", () => {
    expect(scale.furthest).toBe(galaxy);
    expect(scale.photograph).toBeCloseTo(1, 9);
  });

  it("gives the stars a part of their own, ending in a break", () => {
    expect(scale.starsEnd).toBeCloseTo(0.4, 9);
    expect(scale.breaks).toBe(true);
    expect(scale.at(starsEnd / 2)).toBeCloseTo(0.2, 9);
    expect(scale.at((starsEnd + galaxy) / 2)).toBeCloseTo(0.7, 9);
  });

  it("only ever moves the thumb further from Earth as the reader goes further", () => {
    const distances = [0, 1000, starsEnd - 1, starsEnd, starsEnd + 1, 1e6];
    const places = distances.map(scale.at);
    for (let i = 1; i < places.length; i++) {
      expect(places[i]).toBeGreaterThan(places[i - 1]);
    }
  });

  it("turns a place on the scale into a distance, and back", () => {
    for (const lightYears of [0, 5000, starsEnd, 1e6, 2e7]) {
      expect(scale.lightYearsAt(scale.at(lightYears))).toBeCloseTo(
        lightYears,
        3,
      );
    }
  });
});
