import { describe, expect, it } from "vitest";
import { travelFor } from "./travel";

// The Rosette Nebula, about 5,200 light-years from Earth.
const nebula = 5200;
const travel = travelFor(nebula);
const { closest, lightYearsFromEarth, alongAt, pinchesTo, pinchedTo } = travel;

// Evenly spaced points along the way, from Earth (0) to as close as the reader can come (1).
const steps = (count: number, from = 0, to = 1) =>
  Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count);

describe("travel toward the photograph", () => {
  it("starts at Earth and ends as close as the reader can come", () => {
    expect(lightYearsFromEarth(0)).toBeCloseTo(0, 6);
    expect(lightYearsFromEarth(1)).toBeCloseTo(closest, 6);
  });

  it("stops short of the photograph", () => {
    expect(closest).toBeGreaterThan(0);
    expect(closest).toBeLessThan(nebula);
  });

  it("turns a distance into how far along the way it is, and back", () => {
    for (const along of steps(20)) {
      expect(alongAt(lightYearsFromEarth(along))).toBeCloseTo(along, 9);
    }
    for (const lightYears of [0, 12, 400, 2600, 4700, closest]) {
      expect(lightYearsFromEarth(alongAt(lightYears))).toBeCloseTo(
        lightYears,
        6,
      );
    }
  });

  it("counts a distance past either end as that end", () => {
    expect(alongAt(-50)).toBe(0);
    expect(alongAt(nebula)).toBeCloseTo(1, 9);
  });

  it("only ever moves the reader closer as they go along", () => {
    const distances = steps(200).map(lightYearsFromEarth);
    for (let i = 1; i < distances.length; i++) {
      expect(distances[i]).toBeGreaterThan(distances[i - 1]);
    }
  });

  it("travels more slowly near Earth and near the photograph than halfway", () => {
    const stepAt = (along: number) =>
      lightYearsFromEarth(along + 0.01) - lightYearsFromEarth(along);
    expect(stepAt(0)).toBeLessThan(stepAt(0.5));
    expect(stepAt(0.99)).toBeLessThan(stepAt(0.5));
  });
});

describe("pinching", () => {
  it("turns a distance into a number of pinches from Earth, and back", () => {
    for (const lightYears of [0, 50, 1000, 3000, 4500, 4900, closest]) {
      expect(pinchedTo(pinchesTo(lightYears))).toBeCloseTo(lightYears, 6);
    }
  });

  it("travels the same number of light-years with each pinch far from the photograph", () => {
    const first = pinchedTo(1) - pinchedTo(0);
    expect(pinchedTo(6) - pinchedTo(5)).toBeCloseTo(first, 6);
  });

  it("makes the photograph grow by the same amount with each pinch near it", () => {
    // The photograph looks larger by as much as the distance left to it shrinks.
    const near = pinchesTo(closest);
    const growth = (pinches: number) =>
      (nebula - pinchedTo(pinches - 1)) / (nebula - pinchedTo(pinches));
    expect(growth(near)).toBeGreaterThan(1);
    expect(growth(near - 1)).toBeCloseTo(growth(near), 9);
  });

  it("takes a dozen or two pinches for the whole way", () => {
    expect(pinchesTo(closest)).toBeGreaterThan(12);
    expect(pinchesTo(closest)).toBeLessThan(24);
  });

  it("switches from steady travel to growing the photograph without a jump in speed", () => {
    // Light-years per pinch, measured over a small part of a pinch.
    const h = 1e-4;
    const speeds = steps(4000, 0, pinchesTo(closest) - h).map(
      (pinches) => (pinchedTo(pinches + h) - pinchedTo(pinches)) / h,
    );
    for (let i = 1; i < speeds.length; i++) {
      expect(speeds[i] / speeds[i - 1]).toBeCloseTo(1, 2);
    }
  });
});

describe("dragging", () => {
  it("never moves the photograph faster than the pointer", () => {
    for (const along of steps(100)) {
      const speed = travel.dragSpeed(along);
      expect(speed).toBeGreaterThan(0);
      expect(speed).toBeLessThanOrEqual(1);
    }
  });

  it("moves the photograph faster as the reader comes closer", () => {
    const speeds = steps(100).map(travel.dragSpeed);
    for (let i = 1; i < speeds.length; i++) {
      expect(speeds[i]).toBeGreaterThan(speeds[i - 1]);
    }
  });

  it("moves the photograph at about six-tenths of the pointer's speed as close as the reader can come", () => {
    expect(travel.dragSpeed(1)).toBeCloseTo(0.6, 2);
  });
});
