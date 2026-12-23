import { describe, expect, it } from "vitest";
import type { CatalogObject } from "./object-size";
import {
  distanceText,
  farComparedWith,
  alsoInView,
  objectInView,
  withSharedTrips,
  photographedInView,
  outlineOnPhotograph,
  placeOnPhotograph,
  type MainObject,
  type OtherObject,
} from "./other-objects";
import type { PlateSolve } from "./stars";

const pinwheel = { name: "the Pinwheel Galaxy", distance: 21_000_000 };

it("compares apparent and physical spans separately", () => {
  const main = { ...pinwheel, major: 21.88 };
  expect(distanceText(100_456_171, main, { major: 3.99 })).toContain(
    "roughly the same size",
  );
  expect(distanceText(22_000_000, main, { major: 3.44 })).toContain(
    "six times as wide",
  );
  expect(distanceText(22_000_000, pinwheel, { major: 4, minor: 1 })).toContain(
    "four times as long",
  );
});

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
  wikipedia: "NGC 5474",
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

describe("what In the sky says about the objects, grouped by distance", () => {
  const at = (simbad: string, lightYears?: number): OtherObject => {
    const { distance: _, ...catalog } = ngc5474;
    return {
      simbad,
      type: "Galaxy",
      catalog: lightYears
        ? { ...catalog, distance: { lightYears, measurements: 3 } }
        : catalog,
    };
  };
  const said = (objects: OtherObject[], main: MainObject = pinwheel) =>
    alsoInView(objects, main);

  it("calls an object by the entry's name for it, capitalized when it starts the sentence", () => {
    const flamingStar = { name: "the Flaming Star Nebula", distance: 1500 };
    expect(
      said(
        [{ ...at("IC 410", 11_000), name: "the Tadpoles Nebula" }],
        flamingStar,
      ),
    ).toBe(
      "The Tadpoles Nebula lies about seven times as far away as the Flaming Star Nebula.",
    );
  });

  it("names the companions and the galaxies farther away together, nearest first", () => {
    expect(
      said([
        at("NGC 5474", 22_400_000),
        at("NGC 5485", 87_000_000),
        at("NGC 5477", 22_000_000),
        at("NGC 5473", 109_000_000),
      ]),
    ).toBe(
      "NGC 5477 and NGC 5474 lie about as far away as the Pinwheel Galaxy; NGC 5485 and NGC 5473 lie about four to five times as far away.",
    );
  });

  it("names the photographed object in the first comparison, whichever it is", () => {
    expect(said([at("NGC 5485", 87_000_000)])).toBe(
      "NGC 5485 lies about four times as far away as the Pinwheel Galaxy.",
    );
    expect(said([at("A", 7_000_000), at("B", 30_000_000)])).toBe(
      "A lies about three times nearer than the Pinwheel Galaxy; B lies farther away.",
    );
  });

  it("says twice rather than two times", () => {
    expect(said([at("NGC 5485", 44_000_000)])).toBe(
      "NGC 5485 lies about twice as far away as the Pinwheel Galaxy.",
    );
  });

  it("puts the objects SIMBAD lists no distance for last", () => {
    expect(said([at("A"), at("B"), at("NGC 5474", 22_400_000)])).toBe(
      "NGC 5474 lies about as far away as the Pinwheel Galaxy; SIMBAD doesn’t list how far away A and B are.",
    );
    expect(said([at("A")])).toBe("SIMBAD doesn’t list how far away A is.");
  });

  it("places an object at the distance the entry gives it, rather than SIMBAD's", () => {
    expect(
      said([{ ...at("NGC 5485", 87_000_000), distance: 22_000_000 }]),
    ).toBe("NGC 5485 lies about as far away as the Pinwheel Galaxy.");
  });

  it("gives each object's own distance when the entry doesn't give the photographed object's", () => {
    expect(
      said([at("NGC 5485", 87_000_000), at("NGC 5474", 22_400_000)], {
        name: "the Pinwheel Galaxy",
      }),
    ).toBe(
      "NGC 5474 lies 22 million light-years away; NGC 5485 lies 87 million light-years away.",
    );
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
    expect(shown.wikipedia).toBe(ngc5474.wikipedia);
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

  it("goes by the entry's name for it when there is one, as a label starts it", () => {
    expect(
      objectInView(
        {
          simbad: "IC 410",
          name: "the Tadpoles Nebula",
          type: "Emission nebula",
          catalog: ngc5474,
        },
        pinwheel,
        northUp,
      ).name,
    ).toBe("Tadpoles Nebula");
  });

  it("is outlined where the entry traces it, rather than at the catalog's size", () => {
    expect(
      objectInView(
        {
          simbad: "NGC 5474",
          type: "Dwarf spiral galaxy",
          catalog: ngc5474,
          outline: { x: 100, y: 200, width: 60, height: 40, angle: 30 },
        },
        pinwheel,
        northUp,
      ).outline,
    ).toEqual({ x: 100, y: 200, rx: 30, ry: 20, rotation: 30 });
  });

  it("uses the distance the entry gives, and leaves out SIMBAD's", () => {
    const placed = objectInView(
      {
        simbad: "NGC 5474",
        type: "Dwarf spiral galaxy",
        catalog: ngc5474,
        distance: 44_000_000,
      },
      pinwheel,
      northUp,
    );
    expect(placed.text).toContain("44 million light-years");
    expect(placed.details).toEqual({
      onSky: "6′ by 3′",
      realSize: "About 80,000 light-years from end to end",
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

describe("which objects get a 3D trip of their own", () => {
  const flamingStar = { name: "the Flaming Star Nebula", distance: 1500 };
  const tadpoles = (trip?: boolean) =>
    objectInView(
      {
        simbad: "IC 410",
        name: "the Tadpoles Nebula",
        type: "Emission nebula",
        catalog: ngc5474,
        distance: 11_000,
        "trip-in-3d": trip,
      },
      flamingStar,
      northUp,
    );

  it("goes to one the entry gives a trip, at its own distance", () => {
    expect(tadpoles(true).trip).toMatchObject({
      to: "IC 410",
      distance: 11_000,
      name: "the Tadpoles Nebula",
      label: "Tadpoles Nebula",
    });
  });

  it("leaves out the others, however far apart they are", () => {
    expect(tadpoles().trip).toBeUndefined();
  });

  it("gives two that share a trip the same one, around both and midway between their distances", () => {
    const spider = {
      simbad: "IC 417",
      name: "the Spider",
      type: "Emission nebula",
      catalog: ngc5474,
      distance: 6500,
      outline: { x: 7000, y: 3000, width: 800, height: 600 },
      "trip-in-3d": true,
    };
    const fly = {
      ...spider,
      simbad: "NGC 1931",
      name: "the Fly",
      distance: 7300,
      outline: { x: 8000, y: 2500, width: 400, height: 400 },
      "trip-in-3d": undefined,
      "trip-in-3d-with": "IC 417",
    };
    const listed = [spider, fly];
    const [first, second] = withSharedTrips(
      listed.map((object) => objectInView(object, flamingStar, northUp)),
      listed,
    );
    expect(first.trip).toEqual({
      to: "IC 417",
      distance: 6900,
      between: [6500, 7300],
      names: ["the Spider", "the Fly"],
      name: "the Spider and the Fly",
      label: "Spider and Fly",
      outline: { x: 7400, y: 2800, rx: 800, ry: 500, rotation: 0 },
    });
    expect(second.trip).toEqual(first.trip);
  });
});

describe("what the panel says about the photographed object", () => {
  const m101: CatalogObject = {
    ...ngc5474,
    wikipedia: "Pinwheel Galaxy",
    major: 21.88,
    minor: 20.89,
    object: "M 101",
  };
  const shown = photographedInView(
    {
      simbad: "M 101",
      name: pinwheel.name,
      type: "Spiral galaxy",
      catalog: m101,
      distance: pinwheel.distance,
    },
    northUp,
  );

  it("calls it by its own name, as a label starts it", () => {
    expect(shown.name).toBe("Pinwheel Galaxy");
  });

  it("gives its distance rather than comparing it with itself", () => {
    expect(shown.text).toBe("About 21 million light-years away.");
  });
});
