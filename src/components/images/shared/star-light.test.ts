import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { NO_COLOR, readStars, type Stars } from "@/utils/stars";
import {
  FLOATS_PER_STAR,
  reachOf,
  reachOnPhotograph,
  ROSETTE_STAR,
  starRingRadius,
  distantLightVertices,
  starVertices,
} from "./star-light";

// As the Rosette's photograph shows its stars.
const rosette = ROSETTE_STAR;

// Stars from Gaia, each given as its magnitude and its color (BP − RP), on a
// photograph that shows them as the Rosette's does.
function starsOf(...measured: { magnitude: number; color: number }[]): Stars {
  const count = measured.length;
  return {
    count,
    photographed: rosette,
    placedOn: { width: 4585, height: 3475 },
    x: new Float32Array(count),
    y: new Float32Array(count),
    distance: new Float32Array(count).fill(1000),
    nearest: new Float32Array(count).fill(900),
    farthest: new Float32Array(count).fill(1100),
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
    vertices.subarray(star * FLOATS_PER_STAR + 5, (star + 1) * FLOATS_PER_STAR),
  );

const atEarth = [0, 0, 0];
// From Earth, one pixel of the photograph is about half a pixel of the page.
const pixelsPerPixel = 0.5;
// One pixel of the canvas to each pixel of the page.
const screenPixel = 1;
// Light fainter than this doesn't stand out against the nebula.
const noticeable = 0.05;

describe("how far a star's light reaches", () => {
  it("reaches farther for a brighter star", () => {
    const vertices = starVertices(
      starsOf({ magnitude: 8.2, color: 0.6 }, { magnitude: 11.5, color: 0.6 }),
      ahead,
    );
    const bright = reachOf(
      vertices,
      0,
      atEarth,
      pixelsPerPixel,
      screenPixel,
      noticeable,
    );
    const faint = reachOf(
      vertices,
      1,
      atEarth,
      pixelsPerPixel,
      screenPixel,
      noticeable,
    );
    expect(faint).toBeGreaterThan(0);
    expect(bright).toBeGreaterThan(faint);
  });

  it("is nothing for a star too faint to notice", () => {
    const vertices = starVertices(
      starsOf({ magnitude: 20.4, color: 1.1 }),
      ahead,
    );
    expect(
      reachOf(vertices, 0, atEarth, pixelsPerPixel, screenPixel, noticeable),
    ).toBe(0);
  });

  it("reaches farther as the reader comes closer to the star", () => {
    const vertices = starVertices(
      starsOf({ magnitude: 13, color: 0.9 }),
      ahead,
    );
    const fromEarth = reachOf(
      vertices,
      0,
      atEarth,
      pixelsPerPixel,
      screenPixel,
      noticeable,
    );
    const halfway = reachOf(
      vertices,
      0,
      [0, 0, 500],
      pixelsPerPixel,
      screenPixel,
      noticeable,
    );
    expect(halfway).toBeGreaterThan(fromEarth);
  });

  it("fades beside the reader on a flight, but not where a flight stops", () => {
    const vertices = starVertices(starsOf({ magnitude: 9, color: 0.9 }), ahead);
    const reach = (lightYears: number, dimsBeside: number) =>
      reachOf(vertices, 0, [0, 0, lightYears], 2, 1, noticeable, dimsBeside);
    expect(reach(980, 0)).toBeGreaterThan(0);
    expect(reach(980, 1)).toBe(0);
    expect(reach(850, 1)).toBeLessThan(reach(850, 0));
    expect(reach(700, 1)).toBe(reach(700, 0));
  });

  it("reaches as far on the page on a screen with twice the pixels", () => {
    const vertices = starVertices(starsOf({ magnitude: 9, color: 0.9 }), ahead);
    const halfway = [0, 0, 500];
    const ordinary = reachOf(vertices, 0, halfway, 2, 1, noticeable);
    const dense = reachOf(vertices, 0, halfway, 4, 2, noticeable);
    expect(dense).toBeCloseTo(ordinary, 6);
  });
});

describe("how far a star's light reaches on the photograph", () => {
  const stars = starsOf(
    { magnitude: 8.2, color: 0.6 },
    { magnitude: 20.4, color: 1.1 },
  );

  it("reaches as far as it does in the 3D view at Earth", () => {
    const vertices = starVertices(stars, ahead);
    expect(reachOnPhotograph(stars, 0, pixelsPerPixel, noticeable)).toBeCloseTo(
      reachOf(vertices, 0, atEarth, pixelsPerPixel, screenPixel, noticeable),
      6,
    );
  });

  it("reaches farther with the photograph zoomed in", () => {
    expect(reachOnPhotograph(stars, 0, 2, noticeable)).toBeGreaterThan(
      reachOnPhotograph(stars, 0, 0.5, noticeable),
    );
  });

  it("is nothing for a star too faint to notice", () => {
    expect(reachOnPhotograph(stars, 1, pixelsPerPixel, noticeable)).toBe(0);
  });
});

describe("the ring around a star", () => {
  it("goes a little outside its light", () => {
    expect(starRingRadius(20)).toBeGreaterThan(20);
  });

  it("is never too small to see, even around a star too faint to notice", () => {
    expect(starRingRadius(0)).toBeGreaterThan(0);
    expect(starRingRadius(0)).toBe(starRingRadius(1));
  });
});

describe("how a photograph shows its stars", () => {
  it("is measured against the stars on the Rosette sample's photograph, which the drawing was matched to", () => {
    const file = readFileSync(
      new URL(
        "../../../../samples/images/the-rosette-nebula/stars.bin",
        import.meta.url,
      ),
    );
    const { photographed } = readStars(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
    );
    expect(photographed.peak).toBeCloseTo(ROSETTE_STAR.peak, 3);
    expect(photographed.spread).toBeCloseTo(ROSETTE_STAR.spread, 1);
  });

  const reachOn = (photographed: Stars["photographed"]) => {
    const stars = starsOf({ magnitude: 13, color: 0.9 });
    const vertices = starVertices({ ...stars, photographed }, ahead);
    return reachOf(vertices, 0, atEarth, 2, screenPixel, noticeable);
  };

  it("reaches farther on a photograph whose stars are brighter", () => {
    expect(reachOn({ ...rosette, peak: 4 })).toBeGreaterThan(reachOn(rosette));
  });

  it("reaches less far on a photograph whose stars spread over fewer pixels", () => {
    expect(reachOn({ ...rosette, spread: 6 })).toBeLessThan(reachOn(rosette));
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

  it("gives every star a tint the screen can show", () => {
    for (const color of [-1, -0.4, 0, 0.8, 1.5, 3, 6]) {
      const vertices = starVertices(starsOf({ magnitude: 9, color }), ahead);
      for (const channel of tintOf(vertices, 0)) {
        expect(channel).toBeGreaterThan(0);
        expect(channel).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe("a star's vertex", () => {
  it("holds where the star is placed", () => {
    const vertices = starVertices(
      starsOf({ magnitude: 12.345, color: 0.5 }),
      ahead,
    );
    expect(vertices.length).toBe(FLOATS_PER_STAR);
    expect(Array.from(vertices.subarray(0, 3))).toEqual([0, 0, 1000]);
  });
});

describe("a distant light's vertex", () => {
  it("holds its pixel on the photograph and the light of a star as bright", () => {
    const [x, y, z, ...light] = distantLightVertices(
      [{ x: 377, y: 771, magnitude: 9, color: 0.9 }],
      rosette,
    );
    expect([x, y, z]).toEqual([377, 771, 0]);
    const star = starVertices(starsOf({ magnitude: 9, color: 0.9 }), ahead);
    expect(light).toEqual(Array.from(star).slice(3));
  });
});
