/** Where the 3D view flies to show what's worth finding, on a photograph 3,000 by 2,000 pixels of a nebula 5,000 light-years away. */
import { describe, expect, it } from "vitest";
import { flightBetween, spotBeforeObject, spotBeforeStars } from "./flight";
import { projectionFor, type Spot } from "./projection";
import { travelFor } from "./travel";

const nebula = 5000;
const [width, height] = [3000, 2000];
const stage = { clientWidth: 900, clientHeight: 600, width: 900, height: 600 };

function around(distance = nebula) {
  const travel = travelFor(distance, 5000);
  const projection = projectionFor(
    {
      width,
      height,
      distance,
      plateSolve: {
        CRPIX1: 1500,
        CRPIX2: 1000,
        CRVAL1: 98,
        CRVAL2: 5,
        CD1_1: 1 / 1800,
        CD1_2: 0,
        CD2_1: 0,
        CD2_2: 1 / 1800,
      },
    },
    stage,
    travel,
  );
  return { travel, projection, stage };
}

function onStage(point: number[], spot: Spot, { projection } = around()) {
  const { eye, aim } = projection.camera(spot);
  return projection.onStage(point, eye, aim, spot.along);
}

describe("a star worth finding", () => {
  const { travel, projection } = around();

  it("is looked at from most of the way to it, in the middle of the stage", () => {
    const star = projection.place(2000, 700, 400);
    const spot = spotBeforeStars([star], around());
    expect(travel.lightYearsFromEarth(spot.along)).toBeCloseTo(280, 0);
    const [x, y] = onStage(star, spot);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
  });

  it("is looked at through the photograph's distance when it's behind it", () => {
    const spot = spotBeforeStars(
      [projection.place(1500, 1000, 9000)],
      around(),
    );
    expect(travel.lightYearsFromEarth(spot.along)).toBeCloseTo(3250);
  });

  it("is in the middle even on the way to a galaxy, where dragging can't move the view", () => {
    const galaxy = around(20_000_000);
    const star = galaxy.projection.place(2900, 100, 270);
    const spot = spotBeforeStars([star], galaxy);
    const [x, y] = onStage(star, spot, galaxy);
    expect(Math.hypot(x, y)).toBeLessThan(1);
  });
});

describe("a pair worth finding", () => {
  const { projection } = around();
  const apart = (stars: number[][], spot: Spot) => {
    const [a, b] = stars.map((star) => onStage(star, spot));
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  const fromEarth = { along: 0, x: 1500, y: 1000 };

  it("pulls apart when one star is much farther away", () => {
    const pair = [
      projection.place(800, 700, 240),
      projection.place(820, 700, 4600),
    ];
    expect(apart(pair, fromEarth)).toBeLessThan(10);
    expect(apart(pair, spotBeforeStars(pair, around()))).toBeGreaterThan(150);
  });

  it("stays well inside the stage, however far apart the stars look", () => {
    const pair = [
      projection.place(1200, 700, 270),
      projection.place(1500, 1100, 270),
    ];
    const spot = spotBeforeStars(pair, around());
    for (const star of pair) {
      const [x, y] = onStage(star, spot);
      expect(Math.abs(x)).toBeLessThan(0.4 * stage.clientWidth);
      expect(Math.abs(y)).toBeLessThan(0.4 * stage.clientHeight);
    }
  });

  it("is looked at from Earth when the stars are too far apart to come closer", () => {
    const pair = [
      projection.place(50, 50, 270),
      projection.place(2950, 1950, 270),
    ];
    expect(spotBeforeStars(pair, around()).along).toBeCloseTo(0);
  });
});

describe("an object worth finding", () => {
  const { projection } = around();
  const at = { x: 1200, y: 900 };

  it("fills two-fifths of the stage's shorter side", () => {
    const spot = spotBeforeObject({ ...at, size: 400 }, around());
    expect(400 / projection.photoPixelsPerPixel(spot.along)).toBeCloseTo(240);
  });

  it("is looked at from Earth when it fills more already", () => {
    const spot = spotBeforeObject({ ...at, size: 1800 }, around());
    expect(spot.along).toBeCloseTo(0);
  });
});

describe("a flight", () => {
  const { travel } = around();
  const earth = { along: 0, x: 1500, y: 1000 };
  const there = { along: travel.alongAt(3000), x: 1800, y: 700 };
  const flight = flightBetween(earth, there, around());

  it("goes in a straight line, so nothing sweeps past sideways", () => {
    const halfway = flight.at(0.5);
    const share = travel.lightYearsFromEarth(halfway.along) / 3000;
    expect(halfway.x).toBeCloseTo(1500 + 300 * share);
    expect(halfway.y).toBeCloseTo(1000 - 300 * share);
  });

  it("starts where the reader is and ends exactly there", () => {
    expect(flight.at(0).along).toBeCloseTo(earth.along);
    expect(flight.at(0).x).toBeCloseTo(earth.x);
    expect(flight.at(1)).toEqual(there);
  });

  it("moves sideways at the same distance from Earth too", () => {
    const beside = { ...there, x: 1200 };
    expect(flightBetween(there, beside, around()).at(0.5).x).toBeCloseTo(1500);
  });

  it("pulls back between places far apart, so the reader sees where they're going", () => {
    const close = travel.alongAt(4300);
    const across = flightBetween(
      { along: close, x: 400, y: 1000 },
      { along: close, x: 2600, y: 1000 },
      around(),
    );
    expect(across.at(0.5).along).toBeLessThan(close);
  });

  it("stays past the stars between places on a galaxy, and goes straight through them from Earth", () => {
    const galaxy = around(20_000_000);
    const { lightYearsFromEarth, alongAt, starsPassed } = galaxy.travel;
    const [left, right] = [300, 2700].map((x) => ({
      along: alongAt(100_000),
      x,
      y: 1000,
    }));
    const across = flightBetween(left, right, galaxy).at(0.5);
    expect(lightYearsFromEarth(across.along)).toBeGreaterThanOrEqual(
      starsPassed * 0.999,
    );
    const { along } = flightBetween(earth, left, galaxy).at(0.5);
    expect(along).toBeCloseTo(left.along / 2);
  });

  it("dims stars beside the reader only on the way, not where it starts or ends", () => {
    expect([0, 0.5, 1].map(flight.dimsBesideAt)).toEqual([0, 1, 0]);
  });

  it("takes longer to go farther, and no time to stay", () => {
    const near = { ...earth, along: travel.alongAt(200) };
    const short = flightBetween(earth, near, around()).duration;
    expect(short).toBeLessThan(flight.duration);
    expect(flightBetween(there, there, around()).duration).toBe(0);
  });
});
