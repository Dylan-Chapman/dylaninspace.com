import { describe, expect, it } from "vitest";
import type { ObjectInView } from "@/utils/other-objects";
import type { Scene } from "./depth-view";
import {
  aimedAt,
  destinationsOf,
  headedWhileSettingOff,
  lightYearsSetAt,
  lightYearsTo,
  placeOnWayTo,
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

const aroundTadpoles = { x: 4521, y: 1591, rx: 987, ry: 1002, rotation: 0 };
const tadpoles = objectAt("IC 410", aroundTadpoles, {
  to: "IC 410",
  distance: 11_000,
  names: ["the Tadpoles Nebula"],
  name: "the Tadpoles Nebula",
  label: "Tadpoles Nebula",
  outline: aroundTadpoles,
});
const flamingStar = objectAt("IC 405", {
  x: 2184,
  y: 4170,
  rx: 1443,
  ry: 1069,
  rotation: 0,
});
flamingStar.photographed = true;
const cluster = objectAt("NGC 1893", {
  x: 4490,
  y: 1545,
  rx: 548,
  ry: 512,
  rotation: 0,
});

const scene: Scene = {
  photograph: [],
  starless: [],
  stars: "stars.bin",
  distantLights: [],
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
  // How many of the mosaic's pixels one of the stage's spans, from Earth.
  const onPhone = mosaic.width / 375;
  const onDesktop = mosaic.height / 736;

  it("is the object they aim at", () => {
    for (const scale of [onPhone, onDesktop])
      expect(aimedAt(destinations, [4200, 1500], scale)).toBe(toTadpoles);
  });

  it("isn't an object beside the middle of the photograph when they zoom in there", () => {
    const middle = [mosaic.width / 2, mosaic.height / 2];
    for (const scale of [onPhone, onDesktop]) {
      expect(aimedAt(destinations, middle, scale)).toBeUndefined();
      // Fingers aren't exact.
      const near = [middle[0] + 15 * scale, middle[1] - 10 * scale];
      expect(aimedAt(destinations, near, scale)).toBeUndefined();
    }
  });

  it("is a small object within a fingertip of it", () => {
    const small = { x: 2000, y: 1000, rx: 200, ry: 200, rotation: 0 };
    const toSmall = { ...toTadpoles, outline: small, each: [small] };
    const beside = [2000 + 20 * onPhone, 1000];
    expect(aimedAt([toSmall], beside, onPhone)).toBe(toSmall);
    expect(aimedAt([toSmall], beside, 1)).toBeUndefined();
  });

  it("is a shared trip at any of its objects, but not between them", () => {
    const spider = { x: 2000, y: 1000, rx: 400, ry: 400, rotation: 0 };
    const fly = { ...spider, x: 4000 };
    const shared = { ...toTadpoles, each: [spider, fly] };
    expect(aimedAt([shared], [4000, 1000], 5)).toBe(shared);
    expect(aimedAt([shared], [3000, 1000], 5)).toBeUndefined();
  });
});

it("rounds how far away a destination is to two figures", () => {
  expect(lightYearsTo({ ...toTadpoles, distance: 10_960 })).toBe(
    "11,000 light-years",
  );
});

it("gives the distances of several objects, and the middle where the photograph is set", () => {
  const pair = {
    ...toTadpoles,
    distance: 6900,
    between: [6500, 7300] as [number, number],
  };
  expect(lightYearsTo(pair)).toBe("6,500–7,300 light-years");
  expect(lightYearsSetAt(pair)).toBe("6,900 light-years");
  expect(lightYearsTo({ ...pair, between: [6500, 6510] })).toBe(
    "6,500 light-years",
  );
});

it("places the reader where the photograph looks the same size on another trip", () => {
  const place = { lightYears: 750, ra: 80, dec: 34 };
  expect(placeOnWayTo(place, toFlamingStar, toTadpoles)).toEqual({
    ...place,
    lightYears: 5500,
  });
});

describe("where the reader is headed while setting off", () => {
  const headed = (current: typeof toTadpoles, toward: number[], grown = 1.02) =>
    headedWhileSettingOff(destinations, current, { toward, scale: 1, grown });

  it("changes to another object they travel toward", () => {
    expect(headed(toFlamingStar, [4521, 1591])).toBe(toTadpoles);
    expect(headed(toTadpoles, [2184, 4170])).toBe(toFlamingStar);
  });

  it("stays the same over the rest of the photograph", () => {
    expect(headed(toTadpoles, [500, 500])).toBe(toTadpoles);
  });

  it("no longer changes once the photograph has grown", () => {
    expect(headed(toFlamingStar, [4521, 1591], 1.1)).toBe(toFlamingStar);
  });
});

describe("an object shown at another's distance", () => {
  const view = { middle: [4450, 1600], grown: 3, shorterSide: 2100 };

  it("is noticed once the reader has come to look at it", () => {
    expect(shownAtAnother(destinations, toFlamingStar, view)).toBe(toTadpoles);
    expect(
      shownAtAnother(destinations, toTadpoles, {
        ...view,
        middle: [2184, 4170],
      }),
    ).toBe(toFlamingStar);
  });

  it("is noticed off to the side when the reader traveled toward it", () => {
    const aside = { ...view, middle: [4521, 3000], toward: [4600, 1700] };
    expect(shownAtAnother(destinations, toFlamingStar, aside)).toBe(toTadpoles);
    expect(
      shownAtAnother(destinations, toFlamingStar, { ...aside, grown: 1 }),
    ).toBeUndefined();
  });

  it("isn't noticed at its own distance", () => {
    expect(shownAtAnother(destinations, toTadpoles, view)).toBeUndefined();
  });

  it("isn't noticed from Earth, off to the side, or while it's small", () => {
    const shown = (change: Partial<typeof view>) =>
      shownAtAnother(destinations, toFlamingStar, { ...view, ...change });
    expect(shown({ grown: 1 })).toBeUndefined();
    expect(shown({ middle: [4521, 2400] })).toBeUndefined();
    expect(shown({ shorterSide: 6400 })).toBeUndefined();
  });
});
