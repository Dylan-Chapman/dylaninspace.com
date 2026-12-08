import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NO_COLOR, type Stars } from "@/utils/stars";
import { FLOATS_PER_STAR, reachOf, starVertices } from "./star-light";

// Stars from Gaia, each given as its magnitude and its color (BP − RP).
function starsOf(...measured: { magnitude: number; color: number }[]): Stars {
  const count = measured.length;
  return {
    count,
    x: new Float32Array(count),
    y: new Float32Array(count),
    distance: new Uint16Array(count).fill(1000),
    nearest: new Uint16Array(count).fill(900),
    farthest: new Uint16Array(count).fill(1100),
    magnitude: Uint16Array.from(measured, (s) =>
      Math.round(s.magnitude * 1000),
    ),
    color: Int16Array.from(measured, (s) =>
      s.color === NO_COLOR ? NO_COLOR : Math.round(s.color * 1000),
    ),
  };
}

// Every star straight ahead of Earth, at its distance.
const ahead = (_x: number, _y: number, distance: number) => [0, 0, distance];
const tintOf = (vertices: Float32Array, star: number) =>
  Array.from(
    vertices.subarray(star * FLOATS_PER_STAR + 4, (star + 1) * FLOATS_PER_STAR),
  );

const atEarth = [0, 0, 0];
// From Earth, one pixel of the photograph is about half a pixel of the page.
const pixelsPerPixel = 0.5;
// Light fainter than this doesn't stand out against the nebula.
const noticeable = 0.05;

describe("how far a star's light reaches", () => {
  beforeEach(() => {
    vi.stubGlobal("window", { devicePixelRatio: 1 });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reaches further for a brighter star", () => {
    const vertices = starVertices(
      starsOf({ magnitude: 8.2, color: 0.6 }, { magnitude: 11.5, color: 0.6 }),
      ahead,
    );
    const bright = reachOf(vertices, 0, atEarth, pixelsPerPixel, noticeable);
    const faint = reachOf(vertices, 1, atEarth, pixelsPerPixel, noticeable);
    expect(faint).toBeGreaterThan(0);
    expect(bright).toBeGreaterThan(faint);
  });

  it("is nothing for a star too faint to notice", () => {
    const vertices = starVertices(
      starsOf({ magnitude: 20.4, color: 1.1 }),
      ahead,
    );
    expect(reachOf(vertices, 0, atEarth, pixelsPerPixel, noticeable)).toBe(0);
  });

  it("reaches further as the reader comes closer to the star", () => {
    const vertices = starVertices(
      starsOf({ magnitude: 13, color: 0.9 }),
      ahead,
    );
    const fromEarth = reachOf(vertices, 0, atEarth, pixelsPerPixel, noticeable);
    const halfway = reachOf(
      vertices,
      0,
      [0, 0, 500],
      pixelsPerPixel,
      noticeable,
    );
    expect(halfway).toBeGreaterThan(fromEarth);
  });
});

describe("a star's color", () => {
  it("is neutral for a star Gaia measured no color for", () => {
    const vertices = starVertices(
      starsOf({ magnitude: 14, color: NO_COLOR }),
      ahead,
    );
    expect(tintOf(vertices, 0)).toEqual([1, 1, 1]);
  });

  it("is bluer for a hot star and more orange for a cool one", () => {
    const vertices = starVertices(
      starsOf({ magnitude: 9, color: -0.2 }, { magnitude: 9, color: 2.4 }),
      ahead,
    );
    const [hotRed, , hotBlue] = tintOf(vertices, 0);
    const [coolRed, , coolBlue] = tintOf(vertices, 1);
    expect(hotBlue).toBeGreaterThan(hotRed);
    expect(coolRed).toBeGreaterThan(coolBlue);
  });

  it("stays pale, with no channel below a third", () => {
    for (const color of [-1, -0.4, 0, 0.8, 1.5, 3, 6]) {
      const vertices = starVertices(starsOf({ magnitude: 9, color }), ahead);
      for (const channel of tintOf(vertices, 0)) {
        expect(channel).toBeGreaterThan(1 / 3);
        expect(channel).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe("a star's vertex", () => {
  it("holds where the star is placed and its magnitude", () => {
    const vertices = starVertices(
      starsOf({ magnitude: 12.345, color: 0.5 }),
      ahead,
    );
    expect(vertices.length).toBe(FLOATS_PER_STAR);
    expect(Array.from(vertices.subarray(0, 3))).toEqual([0, 0, 1000]);
    expect(vertices[3]).toBeCloseTo(12.345, 5);
  });
});
