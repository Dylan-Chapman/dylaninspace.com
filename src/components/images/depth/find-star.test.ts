import { describe, expect, it } from "vitest";
import { pixelToSky, type PlateSolve, type Stars } from "@/utils/stars";
import { starFinder } from "./find-star";
import { projectionFor, type Spot, type StageSize } from "./projection";
import {
  FLOATS_PER_STAR,
  ROSETTE_STAR,
  starVertices,
} from "../shared/star-light";
import { travelFor } from "./travel";

// A photograph 3,000 by 2,000 pixels at 2 arcseconds a pixel, of a nebula
// 5,200 light-years away, shown on a stage 800 by 600 pixels on the page with
// two pixels of the canvas to each pixel of the page. From Earth the whole
// photograph fits on the stage, each pixel of the page showing 3.75 of the
// photograph's.
const width = 3000;
const height = 2000;
const scale = 2 / 3600;
const plateSolve: PlateSolve = {
  CRPIX1: 1500.5,
  CRPIX2: 1000.5,
  CRVAL1: 98.0,
  CRVAL2: 4.9,
  CD1_1: -scale,
  CD1_2: 0,
  CD2_1: 0,
  CD2_2: -scale,
};
const nebula = 5200;
const stage: StageSize = {
  clientWidth: 800,
  clientHeight: 600,
  width: 1600,
  height: 1200,
};
const projection = projectionFor(
  { plateSolve, width, height, distance: nebula },
  stage,
  travelFor(nebula, 28_000),
);

// The stars, stored brightest first as stars.bin stores them: where each
// falls on the photograph, its distance and its magnitude.
const measured = [
  { x: 1500, y: 1000, distance: 3000, magnitude: 6 },
  { x: 100, y: 100, distance: 5000, magnitude: 9 },
  // Just above the photograph, which the stage has room for from Earth.
  { x: 1200, y: -60, distance: 3000, magnitude: 10 },
  // Just right of the bright star, 4.5 pixels of the page away from Earth.
  { x: 1517, y: 1000, distance: 2000, magnitude: 12 },
  { x: 2000, y: 600, distance: 1500, magnitude: 12.5 },
  { x: 2500, y: 1500, distance: 4000, magnitude: 20 },
];
const [bright, corner, pastEdge, besideBright, faint, tooFaint] = [
  0, 1, 2, 3, 4, 5,
];

const stars: Stars = {
  count: measured.length,
  // As the Rosette's photograph shows its stars.
  photographed: ROSETTE_STAR,
  placedOn: { width: 4585, height: 3475 },
  x: Float32Array.from(measured, (s) => s.x),
  y: Float32Array.from(measured, (s) => s.y),
  distance: Float32Array.from(measured, (s) => s.distance),
  nearest: Float32Array.from(measured, (s) => s.distance - 100),
  farthest: Float32Array.from(measured, (s) => s.distance + 100),
  magnitude: Uint16Array.from(measured, (s) => s.magnitude * 1000),
  color: Int16Array.from(measured, () => 800),
};
const vertices = starVertices(stars, projection.place);

const finderAt = (shown: Spot) =>
  starFinder({
    stars,
    vertices,
    solve: plateSolve,
    projection,
    stage,
    screenPixel: () => 2,
    dimsBeside: () => 0,
    shown,
  });

// Where a star is drawn on the stage, in pixels from its middle.
function drawnAt(star: number, shown: Spot) {
  const { eye, aim } = projection.camera(shown);
  const at = star * FLOATS_PER_STAR;
  return projection.onStage(
    vertices.subarray(at, at + 3),
    eye,
    aim,
    shown.along,
  );
}

const fromEarth = { along: 0, x: width / 2, y: height / 2 };
// Partway to the nebula, where the star in the corner is off the stage.
const alongTheWay = { along: 0.2, x: width / 2, y: height / 2 };
const onTheStage = ([x, y]: number[]) => Math.abs(x) < 400 && Math.abs(y) < 300;
// How far from the edge of a star's light a click can be and still choose it.
const clickReach = 4;

describe("the star drawn at a point of the stage", () => {
  it.each([
    ["from Earth", fromEarth],
    ["along the way", alongTheWay],
  ])("is the star drawn there, seen %s", (_, shown) => {
    const finder = finderAt(shown);
    for (const star of [bright, besideBright, faint]) {
      const point = drawnAt(star, shown);
      expect(onTheStage(point)).toBe(true);
      expect(finder.at(point, clickReach)).toBe(star);
    }
  });

  it("is a bright star rather than a fainter one drawn nearer the click", () => {
    const [x, y] = drawnAt(bright, fromEarth);
    const click = [x + 3, y];
    const away = (star: number) => {
      const [starX, starY] = drawnAt(star, fromEarth);
      return Math.hypot(starX - click[0], starY - click[1]);
    };
    expect(away(besideBright)).toBeLessThan(away(bright));
    expect(finderAt(fromEarth).at(click, clickReach)).toBe(bright);
  });

  it("isn't a star too faint to notice, even when the click is on it", () => {
    expect(
      finderAt(fromEarth).at(drawnAt(tooFaint, fromEarth), clickReach),
    ).toBe(-1);
  });

  it("is no star when the click is on empty sky", () => {
    expect(finderAt(fromEarth).at([-200, 100], clickReach)).toBe(-1);
  });

  it("is no star past the photograph's edges, where stars aren't drawn", () => {
    const [x, y] = drawnAt(pastEdge, fromEarth);
    expect(onTheStage([x, y])).toBe(true);
    expect(finderAt(fromEarth).at([x, y], clickReach)).toBe(-1);
  });
});

describe("the next star", () => {
  it("steps from the brightest to the faintest noticeable star, then past the end", () => {
    const finder = finderAt(fromEarth);
    const order: number[] = [];
    for (let star = finder.next(-1, 1); star !== -1;) {
      order.push(star);
      star = finder.next(star, 1);
    }
    expect(order).toEqual([bright, corner, besideBright, faint]);
  });

  it("steps back from the faintest noticeable star with step -1", () => {
    const finder = finderAt(fromEarth);
    expect(finder.next(-1, -1)).toBe(faint);
    expect(finder.next(besideBright, -1)).toBe(corner);
    expect(finder.next(bright, -1)).toBe(-1);
  });

  it("skips a star that isn't on the stage", () => {
    expect(onTheStage(drawnAt(corner, alongTheWay))).toBe(false);
    const finder = finderAt(alongTheWay);
    expect(finder.next(bright, 1)).toBe(besideBright);
    expect(finder.next(besideBright, -1)).toBe(bright);
  });
});

describe("the star at a point of the sky", () => {
  it("is the star the photograph shows there", () => {
    const finder = finderAt(fromEarth);
    for (let star = 0; star < stars.count; star++) {
      const [ra, dec] = pixelToSky(plateSolve, stars.x[star], stars.y[star]);
      expect(finder.on({ ra, dec })).toBe(star);
    }
  });

  it("is no star a few pixels away from one", () => {
    const [ra, dec] = pixelToSky(plateSolve, 1500, 1005);
    expect(finderAt(fromEarth).on({ ra, dec })).toBe(-1);
  });
});
