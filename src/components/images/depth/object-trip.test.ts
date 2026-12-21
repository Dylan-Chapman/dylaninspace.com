import { describe, expect, it } from "vitest";
import type { ObjectInView } from "@/utils/other-objects";
import type { Stars } from "@/utils/stars";
import type { Scene } from "./depth-view";
import {
  cropAround,
  destinationsOf,
  magnifiedAtEarth,
  sceneForTrip,
  solveIn,
  starsIn,
} from "./object-trip";

// As on the Flaming Star mosaic, 8,588 by 6,408 pixels.
const mosaic = { width: 8588, height: 6408 };

const objectAt = (
  simbad: string,
  outline: ObjectInView["outline"],
  trip?: ObjectInView["trip"],
): ObjectInView => ({
  simbad,
  name: simbad,
  kind: "Emission nebula",
  text: "",
  details: { onSky: "" },
  href: "",
  outline,
  trip,
});

const tadpoles = objectAt(
  "IC 410",
  { x: 5508, y: 2593, rx: 987, ry: 1002, rotation: 0 },
  { distance: 11_000, name: "the Tadpoles Nebula" },
);
const flamingStar = objectAt("IC 405", {
  x: 3627,
  y: 5239,
  rx: 1443,
  ry: 1069,
  rotation: 0,
});
const cluster = objectAt("NGC 1893", {
  x: 5038,
  y: 2057,
  rx: 548,
  ry: 512,
  rotation: 0,
});

const scene: Scene = {
  photograph: [],
  starless: [],
  stars: "stars.bin",
  distance: 1500,
  name: "the Flaming Star Nebula",
  plateSolve: {
    CRPIX1: 4294,
    CRPIX2: 3204,
    CRVAL1: 80.4,
    CRVAL2: 34.2,
    CD1_1: 0.0005,
    CD1_2: 0,
    CD2_1: 0,
    CD2_2: 0.0005,
  },
  ...mosaic,
  sky: "sky.json",
  others: [flamingStar, tadpoles, cluster],
};

describe("the part of the photograph a trip to one object shows", () => {
  it("frames the object with room around it, centered on it", () => {
    const crop = cropAround(tadpoles.outline, mosaic);
    expect(crop.width).toBeGreaterThan(2 * 987);
    expect(crop.left + crop.width / 2).toBeCloseTo(5508, 0);
    expect(crop.top + crop.height / 2).toBeCloseTo(2593, 0);
  });

  it("frames a turned outline by how far it reaches across and down", () => {
    const long = { x: 4000, y: 3000, rx: 2000, ry: 200, rotation: 90 };
    const crop = cropAround(long, mosaic);
    expect(crop.height).toBeGreaterThan(crop.width);
  });

  it("shows at least a third of the photograph's shorter side around a small object", () => {
    const small = { x: 8161, y: 2529, rx: 234, ry: 184, rotation: 0 };
    expect(cropAround(small, mosaic).width).toBe(Math.round(6408 / 3));
  });

  it("stays inside the photograph for an object by its edge", () => {
    const small = { x: 8500, y: 100, rx: 234, ry: 184, rotation: 0 };
    const crop = cropAround(small, mosaic);
    expect(crop.left + crop.width).toBe(mosaic.width);
    expect(crop.top).toBe(0);
  });

  it("never reaches past the photograph for an object larger than it", () => {
    const huge = { x: 4294, y: 3204, rx: 9000, ry: 9000, rotation: 0 };
    expect(cropAround(huge, mosaic)).toMatchObject({
      left: 0,
      top: 0,
      ...mosaic,
    });
  });
});

describe("how magnified a crop starts out", () => {
  const crop = {
    left: 0,
    top: 0,
    width: 2000,
    height: 2000,
    photograph: { width: 8000, height: 4000 },
  };

  it("compares how large each shows when it fits the stage", () => {
    // The photograph fits at 5 of its pixels to the stage's 1, and the
    // square crop, by its height, at 2.5.
    expect(magnifiedAtEarth(crop, { width: 1600, height: 800 })).toBe(2);
  });

  it("depends on the stage's shape", () => {
    expect(magnifiedAtEarth(crop, { width: 800, height: 800 })).toBe(4);
  });
});

describe("the scene for a trip to one object", () => {
  const trip = sceneForTrip(scene, "IC 410")!;

  it("travels to the object at its own distance, by its name in the text", () => {
    expect(trip.distance).toBe(11_000);
    expect(trip.name).toBe("the Tadpoles Nebula");
  });

  it("counts the plate solve and outlines from the crop's corner", () => {
    const crop = trip.crop!;
    expect(trip.plateSolve.CRPIX1).toBe(4294 - crop.left);
    expect(trip.others![1].outline.x).toBe(5508 - crop.left);
    expect([trip.width, trip.height]).toEqual([crop.width, crop.height]);
  });

  it("keeps every object in the entry's order", () => {
    expect(trip.others!.map((object) => object.simbad)).toEqual([
      "IC 405",
      "IC 410",
      "NGC 1893",
    ]);
  });

  it("leaves out the trip in from the ground", () => {
    expect(trip.sky).toBeUndefined();
  });

  it("isn't offered for an object without a trip of its own, or one not in the photograph", () => {
    expect(sceneForTrip(scene, "IC 405")).toBeUndefined();
    expect(sceneForTrip(scene, "IC 999")).toBeUndefined();
  });
});

it("moves the solve and the stars by the crop's corner, so a star stays on its pixel", () => {
  const crop = {
    left: 4000,
    top: 1000,
    width: 3000,
    height: 3000,
    photograph: mosaic,
  };
  const stars = {
    x: Float32Array.of(5000),
    y: Float32Array.of(1500),
  } as Stars;
  const moved = starsIn(stars, crop);
  const solve = solveIn(scene.plateSolve, crop);
  expect([moved.x[0], moved.y[0]]).toEqual([1000, 500]);
  expect(moved.x[0] - solve.CRPIX1).toBe(5000 - scene.plateSolve.CRPIX1);
});

describe("where the 3D view can travel", () => {
  it("lists the photographed object, then each object with a trip", () => {
    expect(destinationsOf(scene)).toEqual([
      { name: "Flaming Star Nebula", distance: 1500 },
      { to: "IC 410", name: "IC 410", distance: 11_000 },
    ]);
  });

  it("lists nothing when no object has a trip, as there's nothing to choose", () => {
    expect(
      destinationsOf({ ...scene, others: [flamingStar, cluster] }),
    ).toEqual([]);
  });
});
