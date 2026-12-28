import { describe, expect, it } from "vitest";
import type { PlateSolve } from "@/utils/stars";
import {
  labeledObjectsAddress,
  photographLinkAddress,
  starFinderByName,
  picksIn,
} from "./photograph-link";

// Like the Pinwheel's, whose text names two companions, with two galaxies
// behind, and two stars like the Rosette's.
const hd46150 = { ra: 98.03, dec: 4.94 };
const hd46223 = { ra: 98.13, dec: 4.82 };
const photograph = {
  objects: ["NGC 5474", "NGC 5477"],
  behind: ["LEDA 2480744", "LEDA 2481165"],
  starNamed: (name: string) =>
    ({ "HD 46150": hd46150, "HD 46223": hd46223 })[name],
};
const address = (props: Parameters<typeof photographLinkAddress>[0]) =>
  photographLinkAddress(props, photograph);

describe("a link to the photograph", () => {
  it("labels every object when it names nothing", () => {
    expect(address({})).toBe("#photograph?labels");
  });

  it("opens the side view", () => {
    expect(
      photographLinkAddress({ side: true }, { ...photograph, side: true }),
    ).toBe("#side");
  });

  it("stops the build when the image has no side view to open", () => {
    expect(() => address({ side: true })).toThrow(/side view/);
  });

  it("opens the 3D view on the trip to one object", () => {
    const withTrip = { ...photograph, trips: ["IC 410"] };
    expect(photographLinkAddress({ trip: "IC 410" }, withTrip)).toBe(
      "#3d?to=IC%20410",
    );
  });

  it("stops the build when the object has no trip of its own", () => {
    expect(() => address({ trip: "NGC 5474" })).toThrow(/NGC 5474/);
  });

  it("chooses the one object it names, without labeling the others", () => {
    expect(address({ object: "NGC 5474" })).toBe(
      "#photograph?object=NGC%205474",
    );
  });

  it("chooses a galaxy behind by its name in SIMBAD", () => {
    expect(address({ object: "LEDA 2480744" })).toBe(
      "#photograph?object=LEDA%202480744",
    );
  });

  it("chooses the one star it names, by where it is", () => {
    expect(address({ star: "HD 46150" })).toBe(
      "#photograph?star=98.03000,4.94000",
    );
  });

  it("shows several objects together, with none chosen", () => {
    expect(address({ object: "NGC 5474, NGC 5477" })).toBe(
      "#photograph?show=NGC%205474&show=NGC%205477",
    );
  });

  it("shows several stars together, with none chosen", () => {
    expect(address({ star: "HD 46150,HD 46223" })).toBe(
      "#photograph?show=98.03000,4.94000&show=98.13000,4.82000",
    );
  });

  it("shows the galaxies behind together, even with an object", () => {
    expect(address({ behind: true })).toBe("#photograph?show=behind");
    expect(address({ behind: true, object: "NGC 5474" })).toBe(
      "#photograph?show=behind&show=NGC%205474",
    );
  });

  it("chooses the only galaxy behind, so its name shows", () => {
    const oneBehind = { ...photograph, behind: ["LEDA 2480744"] };
    expect(photographLinkAddress({ behind: true }, oneBehind)).toBe(
      "#photograph?object=LEDA%202480744",
    );
    expect(
      photographLinkAddress(
        { behind: true, object: "LEDA 2480744" },
        oneBehind,
      ),
    ).toBe("#photograph?object=LEDA%202480744");
    expect(
      photographLinkAddress({ behind: true, object: "NGC 5474" }, oneBehind),
    ).toBe("#photograph?show=behind&show=NGC%205474");
  });
});

describe("showing what a photograph labels", () => {
  it("labels every object when there are several", () => {
    expect(labeledObjectsAddress(["NGC 5474", "LEDA 2480744"])).toBe(
      "#photograph?labels",
    );
  });

  it("chooses the only one, so its name shows", () => {
    expect(labeledObjectsAddress(["LEDA 2480744"])).toBe(
      "#photograph?object=LEDA%202480744",
    );
  });
});

describe("what stops the build", () => {
  it("an object the photograph doesn't label", () => {
    expect(() => address({ object: "NGC 5475" })).toThrow(/NGC 5475/);
    expect(() => address({ object: "NGC 5474, NGC 5475" })).toThrow(/NGC 5475/);
  });

  it("the galaxies behind, when the photograph labels none", () => {
    expect(() =>
      photographLinkAddress({ behind: true }, { ...photograph, behind: [] }),
    ).toThrow(/behind/);
  });

  it("a star the star data doesn't list, or an image without star data", () => {
    expect(() => address({ star: "HD 46056" })).toThrow(/HD 46056/);
    expect(() =>
      photographLinkAddress(
        { star: "HD 46150" },
        { ...photograph, starNamed: undefined },
      ),
    ).toThrow(/star data/);
  });

  it("a link outside an image's text", () => {
    expect(() => photographLinkAddress({}, undefined)).toThrow();
  });
});

describe("finding a star by name", () => {
  // A plate solve with its reference point at pixel (100, 100).
  const solve: PlateSolve = {
    CRVAL1: 98,
    CRVAL2: 5,
    CRPIX1: 100,
    CRPIX2: 100,
    CD1_1: -0.001,
    CD1_2: 0,
    CD2_1: 0,
    CD2_2: 0.001,
  };
  const stars = {
    x: new Float32Array([100, 150, 60, 110]),
    y: new Float32Array([100, 80, 40, -5]),
    placedOn: { width: 200, height: 200 },
  };
  const details = [
    { gaia: "1", simbad: "HD 46150" },
    { gaia: "2", simbad: "ksi Per", alias: "Menkib" },
    { gaia: "3" },
    { gaia: "4", simbad: "HD 279304" },
  ];
  const starNamed = starFinderByName(() => ({ stars, details }), solve);

  it("reads the star data only once a name is looked up, and only once", () => {
    let reads = 0;
    const named = starFinderByName(() => {
      reads++;
      return { stars, details };
    }, solve);
    expect(reads).toBe(0);
    named("HD 46150");
    named("Menkib");
    expect(reads).toBe(1);
  });

  it("finds a star by its main name in SIMBAD, where the photograph has it", () => {
    const point = starNamed("HD 46150")!;
    expect(point.ra).toBeCloseTo(98, 6);
    expect(point.dec).toBeCloseTo(5, 6);
  });

  it("finds a star by the name its panel calls it, and by its Greek letter", () => {
    const menkib = starNamed("Menkib");
    expect(menkib).toBeDefined();
    expect(starNamed("ksi Per")).toEqual(menkib);
    expect(starNamed("ξ Per")).toEqual(menkib);
  });

  it("finds nothing by a name no star has", () => {
    expect(starNamed("HD 46223")).toBeUndefined();
    expect(starNamed("")).toBeUndefined();
  });

  it("stops the build over a star just outside the photograph", () => {
    expect(() => starNamed("HD 279304")).toThrow(/outside the photograph/);
  });
});

describe("what's worth finding", () => {
  const photograph = {
    objects: ["NGC 5474"],
    behind: [],
    starNamed: (name: string) =>
      name === "18 Aur" ? { ra: 79.8, dec: 34 } : undefined,
  };

  it("finds each one's star or object", () => {
    expect(
      picksIn(
        [
          { name: "18 Aurigae", why: "It's near.", star: "18 Aur" },
          { name: "A galaxy", why: "It's far.", object: "NGC 5474" },
        ],
        photograph,
      ).map(({ objects, stars }) => ({ objects, stars })),
    ).toEqual([
      { objects: [], stars: [{ ra: 79.8, dec: 34 }] },
      { objects: ["NGC 5474"], stars: [] },
    ]);
  });

  it("finds a place by its own name, since no catalog lists it", () => {
    const outline = { x: 2120, y: 2170, width: 150, height: 330 };
    const paper = { by: "Li et al. (2006)", href: "https://example.org/" };
    const [pillar] = picksIn(
      [{ name: "A pillar", why: "It's dark.", outline, paper }],
      photograph,
    );
    expect(pillar).toMatchObject({ objects: ["A pillar"], outline, paper });
  });

  it("says which ones stay out of the 3D view", () => {
    const jet = { name: "A jet", why: "It's from a star.", object: "NGC 5474" };
    const picks = picksIn(
      [jet, { ...jet, "photograph-only": true }],
      photograph,
    );
    expect(picks.map((pick) => pick.photographOnly)).toEqual([undefined, true]);
  });

  it("stops the build over a name the photograph can't show", () => {
    expect(() =>
      picksIn([{ name: "A star", why: "", star: "19 Aur" }], photograph),
    ).toThrow('The worth-finding star "19 Aur" names a star');
  });
});
