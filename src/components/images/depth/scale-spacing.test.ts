import { describe, expect, it } from "vitest";
import { FURTHEST } from "@/utils/stars";
import { between, scaleSpacing } from "./scale-spacing";
import { travelFor } from "./travel";

describe("the scale toward a nebula", () => {
  // The Rosette Nebula, about 4,600 light-years from Earth.
  const nebula = 4600;
  const spacing = scaleSpacing(nebula, travelFor(nebula));
  const scale = spacing.even;

  it("runs in even light-years, a little past the photograph", () => {
    expect(scale.at(0)).toBe(0);
    expect(scale.at(1150)).toBeCloseTo(0.2, 9);
    expect(scale.photograph).toBeCloseTo(0.8, 9);
    expect(scale.at(spacing.furthest)).toBeCloseTo(1, 9);
  });

  it("stops the slider short of the photograph", () => {
    expect(scale.reach).toBeLessThan(scale.photograph);
  });

  it("runs only as far as the furthest star when the photograph is nearly as far", () => {
    expect(scaleSpacing(60_000, travelFor(60_000)).furthest).toBe(FURTHEST);
  });

  it("never breaks or zooms", () => {
    expect(scale.breaks).toBe(0);
    expect(spacing.amongStars).toBe(scale);
    expect(spacing.zoomsIn(0)).toBe(false);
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
  const spacing = scaleSpacing(galaxy, travelFor(galaxy));
  const { amongStars, even } = spacing;

  it("zooms in on the stars while the reader is among them", () => {
    expect(spacing.zoomsIn(FURTHEST - 1)).toBe(true);
    expect(spacing.zoomsIn(FURTHEST)).toBe(false);
  });

  it("ends at the galaxy, since no star is as far", () => {
    expect(spacing.furthest).toBe(galaxy);
    expect(even.photograph).toBeCloseTo(1, 9);
    expect(amongStars.photograph).toBeCloseTo(1, 9);
  });

  it("gives the stars a part of their own while zoomed in, ending in a break", () => {
    expect(amongStars.starsEnd).toBeCloseTo(0.4, 9);
    expect(amongStars.breaks).toBe(1);
    expect(amongStars.at(FURTHEST / 2)).toBeCloseTo(0.2, 9);
    const half = amongStars.at((FURTHEST + spacing.furthest) / 2);
    expect(half).toBeCloseTo(0.7, 9);
  });

  it("shows how small the stars' part of the way is once zoomed out", () => {
    expect(even.starsEnd).toBeLessThan(0.005);
    expect(even.breaks).toBe(0);
  });

  it("turns a place on the scale into a distance, and back", () => {
    for (const scale of [amongStars, even]) {
      for (const lightYears of [0, 5000, FURTHEST, 1e6, 2e7]) {
        expect(scale.lightYearsAt(scale.at(lightYears))).toBeCloseTo(
          lightYears,
          3,
        );
      }
    }
  });

  it("moves everything evenly from one layout to the other while zooming", () => {
    const halfway = between(amongStars, even, 0.5);
    expect(halfway.starsEnd).toBeCloseTo(
      (amongStars.starsEnd + even.starsEnd) / 2,
      9,
    );
    expect(halfway.breaks).toBeCloseTo(0.5, 9);
    expect(halfway.at(1e6)).toBeCloseTo(
      (amongStars.at(1e6) + even.at(1e6)) / 2,
      9,
    );
    expect(between(amongStars, even, 1).at(1e6)).toBeCloseTo(even.at(1e6), 9);
  });

  it("reads a place picked while zooming as on the layout it's heading for", () => {
    expect(between(amongStars, even, 0.3).lightYearsAt(0.5)).toBe(
      even.lightYearsAt(0.5),
    );
  });
});
