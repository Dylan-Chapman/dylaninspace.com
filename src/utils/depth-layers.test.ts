import { expect, it } from "vitest";
import { depthLayers, MOST_STARS } from "./depth-layers";
import type { GalaxyBehind } from "./galaxies-behind";
import type { CatalogObject } from "./object-size";
import type { PlateSolve, Stars } from "./stars";

// North up and east to the left, a thousandth of a degree to a pixel, with
// the reference point in the middle of a photograph 2000 by 1500 pixels.
const northUp: PlateSolve = {
  CRPIX1: 1000,
  CRPIX2: 750,
  CRVAL1: 210,
  CRVAL2: 54,
  CD1_1: -0.001,
  CD1_2: 0,
  CD2_1: 0,
  CD2_2: -0.001,
};

const galaxy = (
  ra: number,
  dec: number,
  lightYears?: number,
): CatalogObject => ({
  major: 6,
  minor: 6,
  catalog: "simbad",
  object: "",
  bibcode: "",
  ra,
  dec,
  ...(lightYears && { distance: { lightYears, measurements: 9 } }),
});

const behind: GalaxyBehind = {
  simbad: "LEDA 2480744",
  name: "PGC 2480744",
  ra: 210,
  dec: 54.2,
  major: 0.6,
  redshift: 0.0058,
  lightTravelYears: 83e6,
};

const stars: Stars = {
  count: 3,
  photographed: { peak: 1, spread: 30 },
  x: new Float32Array([500, 900, 2400]),
  y: new Float32Array([400, 600, 700]),
  distance: new Float32Array([800, 5000, 3000]),
  nearest: new Float32Array(3),
  farthest: new Float32Array(3),
  magnitude: new Uint16Array([12000, 17500, 11000]),
  color: new Int16Array(3),
};

const layers = depthLayers({
  objects: [
    {
      name: "Pinwheel Galaxy",
      distance: 21e6,
      catalog: galaxy(210, 54, 22.7e6),
    },
    { name: "NGC 5474", catalog: galaxy(210, 53.8, 22.4e6) },
    { name: "NGC 9999", catalog: galaxy(210, 53.9) },
    {
      name: "IC 410",
      distance: 11_000,
      outline: { x: 1200, y: 300, width: 400, height: 600, angle: 20 },
    },
    { name: "IC 417", distance: 7100 },
  ],
  behind: [behind],
  stars,
  solve: northUp,
  width: 2000,
  height: 1500,
});

it("places the photographed object first, at the entry's distance rather than SIMBAD's", () => {
  expect(layers.objects[0]).toMatchObject({
    name: "Pinwheel Galaxy",
    distance: 21e6,
    outline: { x: 1000, y: 750 },
  });
});

it("places the other objects at their distance in SIMBAD and leaves out any with no distance or outline", () => {
  expect(layers.objects.map(({ name, distance }) => [name, distance])).toEqual([
    ["Pinwheel Galaxy", 21e6],
    ["NGC 5474", 22.4e6],
    ["IC 410", 11_000],
  ]);
  expect(layers.objects[1].outline.y).toBeCloseTo(950);
});

it("uses the outline and distance an entry gives in place of the catalog's", () => {
  expect(layers.objects[2].outline).toEqual({
    x: 1200,
    y: 300,
    rx: 200,
    ry: 300,
    rotation: 20,
  });
});

it("places a galaxy behind at the distance its light has traveled", () => {
  expect(layers.behind).toHaveLength(1);
  expect(layers.behind[0].distance).toBe(83e6);
  expect(layers.behind[0].y).toBeCloseTo(550);
  expect(layers.behind[0].radius).toBeCloseTo(5, 0);
});

it("keeps only the stars on the photograph bright enough to draw", () => {
  expect(layers.stars).toEqual([
    { x: 500, y: 400, distance: 800, magnitude: 12 },
  ]);
});

it("keeps only the brightest stars when a field has too many to draw", () => {
  const count = MOST_STARS + 100;
  const crowded: Stars = {
    ...stars,
    count,
    x: new Float32Array(count).fill(500),
    y: new Float32Array(count).fill(400),
    distance: new Float32Array(count).fill(1000),
    magnitude: Uint16Array.from({ length: count }, (_, i) => 15000 - i),
  };
  const { stars: kept } = depthLayers({
    objects: [],
    behind: [],
    stars: crowded,
    solve: northUp,
    width: 2000,
    height: 1500,
  });
  expect(kept).toHaveLength(MOST_STARS);
  expect(kept[0].magnitude).toBe((15000 - count + 1) / 1000);
});
