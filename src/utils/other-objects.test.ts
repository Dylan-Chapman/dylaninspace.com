import { describe, expect, it } from "vitest";
import type { CatalogObject } from "./object-size";
import {
  aboutInView,
  distanceText,
  farComparedWith,
  kindInText,
  objectInView,
  outlineOnPhotograph,
  placeOnPhotograph,
  readableName,
  type MainObject,
  type OtherObject,
} from "./other-objects";
import type { PlateSolve } from "./stars";

const pinwheel = { name: "the Pinwheel Galaxy", distance: 21_000_000 };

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

const ngc5474: CatalogObject = {
  major: 6,
  minor: 3,
  catalog: "simbad",
  object: "NGC  5474",
  bibcode: "2003A&A...412...45P",
  ra: 210,
  dec: 54,
  angle: 0,
  distance: { lightYears: 22_357_000, measurements: 9 },
};

describe("where an object is on the photograph", () => {
  it.each([
    [100, 100, "in the top-left corner"],
    [1000, 100, "near the top"],
    [1900, 100, "in the top-right corner"],
    [100, 750, "near the left edge"],
    [1000, 750, "near the middle"],
    [1900, 750, "near the right edge"],
    [100, 1400, "in the bottom-left corner"],
    [1000, 1400, "near the bottom"],
    [1900, 1400, "in the bottom-right corner"],
  ])("at (%i, %i) of 2000 by 1500 pixels is %s", (x, y, place) => {
    expect(placeOnPhotograph(x, y, 2000, 1500)).toBe(place);
  });

  it("counts a point just past an edge as inside the nearest third", () => {
    expect(placeOnPhotograph(-5, 1510, 2000, 1500)).toBe(
      "in the bottom-left corner",
    );
  });
});

describe("how far an object is compared with the photographed one", () => {
  it("is about as far away within a quarter either way", () => {
    expect(farComparedWith(22_400_000, pinwheel)).toBe(
      "about as far away as the Pinwheel Galaxy",
    );
    expect(farComparedWith(17_000_000, pinwheel)).toBe(
      "about as far away as the Pinwheel Galaxy",
    );
  });

  it("is simply farther or nearer up to not quite twice as far", () => {
    expect(farComparedWith(30_000_000, pinwheel)).toBe(
      "farther away than the Pinwheel Galaxy",
    );
    expect(farComparedWith(14_000_000, pinwheel)).toBe(
      "nearer than the Pinwheel Galaxy",
    );
  });

  it("counts whole times beyond that, with twice for two", () => {
    expect(farComparedWith(87_000_000, pinwheel)).toBe(
      "about four times as far away as the Pinwheel Galaxy",
    );
    expect(farComparedWith(40_000_000, pinwheel)).toBe(
      "about twice as far away as the Pinwheel Galaxy",
    );
    expect(farComparedWith(7_000_000, pinwheel)).toBe(
      "about three times nearer than the Pinwheel Galaxy",
    );
  });

  it("can leave out the photographed object's name", () => {
    expect(farComparedWith(87_000_000, pinwheel, true)).toBe(
      "about four times as far away",
    );
    expect(farComparedWith(14_000_000, pinwheel, true)).toBe("nearer");
  });

  it("rounds large numbers of times roughly", () => {
    expect(farComparedWith(1_000_000_000, pinwheel)).toBe(
      "about 50 times as far away as the Pinwheel Galaxy",
    );
  });
});

describe("the panel's sentences on how far away an object is", () => {
  it("compares it with the photographed object and gives its distance to two figures", () => {
    expect(distanceText(22_357_000, pinwheel)).toBe(
      "About as far away as the Pinwheel Galaxy: 22 million light-years.",
    );
  });

  it("says when it only looks close to the photographed object", () => {
    expect(distanceText(87_000_000, pinwheel)).toBe(
      "About four times as far away as the Pinwheel Galaxy: 87 million light-years. It only looks close to it from here.",
    );
  });

  it("gives the distance alone when the entry doesn't give the photographed object's", () => {
    expect(distanceText(87_000_000, { name: "the Pinwheel Galaxy" })).toBe(
      "About 87 million light-years away.",
    );
  });

  it("says when SIMBAD lists no distance", () => {
    expect(distanceText(undefined, pinwheel)).toBe(
      "SIMBAD lists no distance for it.",
    );
  });
});

describe("the kind of object in running text", () => {
  it("starts lowercase, after a or an", () => {
    expect(kindInText("Dwarf galaxy")).toBe("a dwarf galaxy");
    expect(kindInText("Elliptical galaxy")).toBe("an elliptical galaxy");
  });
});

it("writes SIMBAD's names as a reader would", () => {
  expect(readableName("NGC  5474")).toBe("NGC 5474");
  expect(readableName("NAME Rosette Nebula")).toBe("Rosette Nebula");
});

describe("what In the sky says about each object", () => {
  const other: OtherObject = {
    simbad: "NGC 5474",
    type: "Dwarf spiral galaxy",
    catalog: { ...ngc5474, ra: 211.2, dec: 54.5 },
  };
  const about = (objects: OtherObject[], main: MainObject = pinwheel) =>
    aboutInView(objects, main, northUp, 2000, 1500);

  it("gives its kind, how far it is compared with the photographed object, and where it is", () => {
    expect(about([other])).toEqual([
      "a dwarf spiral galaxy about as far away as the Pinwheel Galaxy, in the top-left corner",
    ]);
  });

  it("names the photographed object only in the first comparison", () => {
    const far = {
      ...other,
      type: "Elliptical galaxy",
      catalog: {
        ...other.catalog,
        distance: { lightYears: 87_000_000, measurements: 9 },
      },
    };
    expect(about([other, far])).toEqual([
      "a dwarf spiral galaxy about as far away as the Pinwheel Galaxy, in the top-left corner",
      "an elliptical galaxy about four times as far away, in the top-left corner",
    ]);
  });

  it("gives its own distance when the entry doesn't give the photographed object's", () => {
    expect(about([other], { name: "the Pinwheel Galaxy" })).toEqual([
      "a dwarf spiral galaxy 22 million light-years away, in the top-left corner",
    ]);
  });

  it("leaves out the distance when SIMBAD lists none, and names the photographed object at the next comparison", () => {
    const { distance: _, ...without } = other.catalog;
    expect(about([{ ...other, catalog: without }, other])).toEqual([
      "a dwarf spiral galaxy, in the top-left corner",
      "a dwarf spiral galaxy about as far away as the Pinwheel Galaxy, in the top-left corner",
    ]);
  });
});

describe("an object's outline on the photograph", () => {
  it("is centered where the plate solve puts it, half its extents wide", () => {
    const { x, y, rx, ry } = outlineOnPhotograph(ngc5474, northUp);
    expect(x).toBeCloseTo(1000);
    expect(y).toBeCloseTo(750);
    expect(rx).toBeCloseTo(50, 0);
    expect(ry).toBeCloseTo(25, 0);
  });

  it("turns its longest extent to the angle east of north", () => {
    // North is up, so an object stretched north to south is turned a
    // quarter turn counterclockwise from the x axis.
    expect(outlineOnPhotograph(ngc5474, northUp).rotation).toBeCloseTo(-90);
    // East is to the left.
    expect(
      Math.abs(
        outlineOnPhotograph({ ...ngc5474, angle: 90 }, northUp).rotation,
      ),
    ).toBeCloseTo(180, 0);
  });

  it("is a circle as wide as its longest extent when SIMBAD lists no angle", () => {
    const { angle: _, ...without } = ngc5474;
    const { rx, ry, rotation } = outlineOnPhotograph(without, northUp);
    expect(ry).toBe(rx);
    expect(rotation).toBe(0);
  });
});

describe("what the 3D view's panel says about an object", () => {
  const shown = objectInView(
    { simbad: "NGC 5474", type: "Dwarf spiral galaxy", catalog: ngc5474 },
    pinwheel,
    northUp,
  );

  it("names it as the entry lists it, and links to its page in SIMBAD", () => {
    expect(shown.name).toBe("NGC 5474");
    expect(shown.href).toContain("Ident=NGC%205474");
  });

  it("gives its size on the sky, its real size and where its distance comes from", () => {
    expect(shown.details).toEqual({
      onSky: "6′ by 3′",
      realSize: "About 40,000 light-years from end to end",
      distance: "22 million light-years, the middle of nine measurements",
    });
  });

  it("gives only its size on the sky when SIMBAD lists no distance", () => {
    const { distance: _, ...without } = ngc5474;
    expect(
      objectInView(
        { simbad: "NGC 5474", type: "Dwarf spiral galaxy", catalog: without },
        pinwheel,
        northUp,
      ).details,
    ).toEqual({ onSky: "6′ by 3′" });
  });
});
