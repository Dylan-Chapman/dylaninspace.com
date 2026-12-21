import { describe, expect, it } from "vitest";
import { travelFor, whereStarsEnd } from "./travel";

// The Rosette Nebula, about 5,200 light-years from Earth, with stars on its
// photograph out to about 28,000.
const nebula = 5200;
const travel = travelFor(nebula, 28_000);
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

  it("stops a crop that starts out magnified where the whole photograph would stop growing", () => {
    const whole = travelFor(11_000, 28_000);
    const crop = travelFor(11_000, 28_000, false, 3);
    // The whole photograph grows 12 times, so a crop already 3 times as
    // large grows 4 times more.
    expect(11_000 / (11_000 - whole.closest)).toBeCloseTo(12, 6);
    expect(11_000 / (11_000 - crop.closest)).toBeCloseTo(4, 6);
  });

  it("lets a crop that starts out greatly magnified still grow a little", () => {
    const crop = travelFor(11_000, 28_000, false, 10);
    expect(11_000 / (11_000 - crop.closest)).toBeCloseTo(2, 6);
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

describe("the way to a galaxy", () => {
  // The Pinwheel Galaxy, about 21 million light-years from Earth, with stars
  // in front of it out to about 45,000.
  const galaxy = 21_000_000;
  const starsEnd = 45_000;
  const toGalaxy = travelFor(galaxy, starsEnd);
  // How many turns of a mouse wheel travel between two distances.
  const turns = (way: typeof travel, from: number, to: number) =>
    ((way.alongAt(to) - way.alongAt(from)) * way.wholeWay) / 0.065;
  // Where the galaxy looks 5% larger than from Earth.
  const startsToGrow = (object: number) => object * (1 - 1 / 1.05);

  it("passes every star before going on to the galaxy", () => {
    expect(toGalaxy.starsPassed).toBe(starsEnd);
  });

  it("passes the stars one by one, in a few dozen turns of the wheel", () => {
    expect(
      toGalaxy.lightYearsFromEarth(0.065 / toGalaxy.wholeWay),
    ).toBeLessThan(300);
    expect(turns(toGalaxy, 0, starsEnd)).toBeGreaterThan(30);
    expect(turns(toGalaxy, 0, starsEnd)).toBeLessThan(60);
  });

  it("crosses the empty space past the stars in a few turns", () => {
    expect(turns(toGalaxy, starsEnd, startsToGrow(galaxy))).toBeLessThan(5);
  });

  it("comes toward the galaxy as slowly as toward a nebula", () => {
    expect(turns(toGalaxy, startsToGrow(galaxy), toGalaxy.closest)).toBeCloseTo(
      turns(travel, startsToGrow(nebula), closest),
      6,
    );
  });

  it("turns a distance into how far along the way it is, and back", () => {
    for (const lightYears of [0, 150, 5000, starsEnd, 1e6, 1.5e7]) {
      expect(
        toGalaxy.lightYearsFromEarth(toGalaxy.alongAt(lightYears)),
      ).toBeCloseTo(lightYears, 3);
    }
  });

  it("only ever moves the reader closer as they go along", () => {
    const distances = steps(2000).map(toGalaxy.lightYearsFromEarth);
    for (let i = 1; i < distances.length; i++) {
      expect(distances[i]).toBeGreaterThan(distances[i - 1]);
    }
  });

  it("passes the stars over a dozen pinches, and the rest of the way as toward a nebula", () => {
    expect(toGalaxy.pinchesTo(starsEnd)).toBeGreaterThan(10);
    for (const lightYears of [0, 150, 5000, starsEnd, 1e6, 1.5e7]) {
      expect(toGalaxy.pinchedTo(toGalaxy.pinchesTo(lightYears))).toBeCloseTo(
        lightYears,
        3,
      );
    }
  });

  it("passes the stars first only on the way to an object at least four times as far as they end", () => {
    // The globular cluster NGC 2419, about 300,000 light-years away, is a
    // part of our own galaxy far beyond its other stars.
    expect(travelFor(300_000, 30_000).starsPassed).toBe(30_000);
    expect(travelFor(160_000, 45_000).starsPassed).toBe(0);
    expect(travel.starsPassed).toBe(0);
  });

  it("goes straight to an object with no stars in front of it", () => {
    expect(travelFor(galaxy, 0).starsPassed).toBe(0);
  });
});

describe("where the stars end", () => {
  it("is where all but the farthest 1% of the stars have been passed", () => {
    const distances = Array.from({ length: 201 }, (_, i) => i * 100);
    expect(whereStarsEnd(distances)).toBe(19_800);
  });

  it("is at Earth with no stars", () => {
    expect(whereStarsEnd([])).toBe(0);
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
});

describe("the trip in from the ground", () => {
  const withTrip = travelFor(nebula, 28_000, true);

  it("starts before Earth only when there's a trip", () => {
    expect(travel.start).toBe(0);
    expect(withTrip.start).toBeLessThan(0);
  });

  it("stays at Earth the whole trip", () => {
    for (const along of steps(10, withTrip.start, 0)) {
      expect(withTrip.lightYearsFromEarth(along)).toBe(0);
    }
  });

  it("runs from the ground at the way's start to Earth", () => {
    expect(withTrip.tripAt(withTrip.start)).toBeCloseTo(0, 9);
    expect(withTrip.tripAt(0)).toBe(1);
    expect(withTrip.tripAt(0.5)).toBe(1);
    expect(withTrip.alongInTrip(0.25)).toBeCloseTo(withTrip.start * 0.75, 9);
    expect(travel.tripAt(0)).toBe(1);
  });

  it("counts pinches back from Earth through the trip, and on toward the photograph as before", () => {
    const { pinchesAt, alongAfterPinches, start } = withTrip;
    expect(pinchesAt(0)).toBeCloseTo(0, 9);
    expect(pinchesAt(start)).toBeLessThan(0);
    for (const along of [...steps(4, start, 0), ...steps(4)]) {
      expect(alongAfterPinches(pinchesAt(along))).toBeCloseTo(along, 6);
    }
    expect(alongAfterPinches(pinchesAt(start) - 3)).toBe(start);
  });

  it("can't pinch out past Earth without a trip", () => {
    expect(travel.alongAfterPinches(-2)).toBe(0);
  });
});
