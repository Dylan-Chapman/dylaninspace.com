import { describe, expect, it } from "vitest";
import type { ObjectInView } from "@/utils/other-objects";
import type { Scene } from "./depth-view";
import {
  destinationAt,
  destinationsOf,
  headedWhileSettingOff,
  lightYearsTo,
  sceneSetAt,
  shownAtAnother,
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

const aroundTadpoles = { x: 5508, y: 2593, rx: 987, ry: 1002, rotation: 0 };
const tadpoles = objectAt("IC 410", aroundTadpoles, {
  to: "IC 410",
  distance: 11_000,
  name: "the Tadpoles Nebula",
  label: "Tadpoles Nebula",
  several: false,
  outline: aroundTadpoles,
});
const flamingStar = objectAt("IC 405", {
  x: 3627,
  y: 5239,
  rx: 1443,
  ry: 1069,
  rotation: 0,
});
flamingStar.photographed = true;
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

const destinations = destinationsOf(scene);
const [toFlamingStar, toTadpoles] = destinations;

describe("where the 3D view can travel", () => {
  it("lists the photographed object, then each object with a trip", () => {
    expect(destinations.map(({ to, name }) => [to, name])).toEqual([
      [undefined, "the Flaming Star Nebula"],
      ["IC 410", "the Tadpoles Nebula"],
    ]);
  });

  it("lists nothing when no object has a trip, as there's nothing to choose", () => {
    expect(
      destinationsOf({ ...scene, others: [flamingStar, cluster] }),
    ).toEqual([]);
  });
});

it("sets the whole photograph at the object's distance", () => {
  const set = sceneSetAt(scene, toTadpoles);
  expect(set.distance).toBe(11_000);
  expect(set.name).toBe("the Tadpoles Nebula");
  expect(set.plateSolve).toBe(scene.plateSolve);
  expect(set.sky).toBe("sky.json");
});

describe("what the reader sets off toward", () => {
  it("is the object under the pointer, or near it", () => {
    expect(destinationAt(destinations, [5000, 2500], 0)).toBe(toTadpoles);
    expect(destinationAt(destinations, [4400, 2593], 0)).toBeUndefined();
    expect(destinationAt(destinations, [4400, 2593], 400)).toBe(toTadpoles);
  });

  it("is nothing over the rest of the photograph", () => {
    expect(destinationAt(destinations, [500, 500], 400)).toBeUndefined();
  });
});

it("rounds how far away a destination is to two figures", () => {
  expect(lightYearsTo({ ...toTadpoles, distance: 10_960 })).toBe(
    "11,000 light-years",
  );
});

describe("where the reader is headed while setting off", () => {
  const headed = (current: typeof toTadpoles, toward: number[], grown = 1.02) =>
    headedWhileSettingOff(destinations, current, { toward, reach: 0, grown });

  it("changes to another object they travel toward", () => {
    expect(headed(toFlamingStar, [5508, 2593])).toBe(toTadpoles);
    expect(headed(toTadpoles, [3627, 5239])).toBe(toFlamingStar);
  });

  it("stays the same over the rest of the photograph", () => {
    expect(headed(toTadpoles, [500, 500])).toBe(toTadpoles);
  });

  it("no longer changes once the photograph has grown", () => {
    expect(headed(toFlamingStar, [5508, 2593], 1.1)).toBe(toFlamingStar);
  });
});

describe("an object shown at another's distance", () => {
  const view = { middle: [5400, 2600], grown: 3, shorterSide: 2100 };

  it("is noticed once the reader has come to look at it", () => {
    expect(shownAtAnother(destinations, toFlamingStar, view)).toBe(toTadpoles);
    expect(
      shownAtAnother(destinations, toTadpoles, {
        ...view,
        middle: [3627, 5239],
      }),
    ).toBe(toFlamingStar);
  });

  it("isn't noticed at its own distance", () => {
    expect(shownAtAnother(destinations, toTadpoles, view)).toBeUndefined();
  });

  it("isn't noticed from Earth, off to the side, or while it's small", () => {
    const shown = (change: Partial<typeof view>) =>
      shownAtAnother(destinations, toFlamingStar, { ...view, ...change });
    expect(shown({ grown: 1 })).toBeUndefined();
    expect(shown({ middle: [5508, 3400] })).toBeUndefined();
    expect(shown({ shorterSide: 6400 })).toBeUndefined();
  });
});
