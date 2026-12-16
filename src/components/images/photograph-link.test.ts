import { describe, expect, it } from "vitest";
import type { PlateSolve } from "@/utils/stars";
import {
  linksToStars,
  photographLinkAddress,
  starFinderByName,
} from "./photograph-link";

// Like the Pinwheel's, whose text names two companions, with one galaxy
// behind, and two stars like the Rosette's.
const hd46150 = { ra: 98.03, dec: 4.94 };
const hd46223 = { ra: 98.13, dec: 4.82 };
const photograph = {
  objects: ["NGC 5474", "NGC 5477"],
  behind: ["LEDA 2480744"],
  starNamed: (name: string) =>
    ({ "HD 46150": hd46150, "HD 46223": hd46223 })[name],
};
const address = (props: Parameters<typeof photographLinkAddress>[0]) =>
  photographLinkAddress(props, photograph);

describe("a link to the photograph", () => {
  it("labels every object when it names nothing", () => {
    expect(address({})).toBe("#photograph?labels");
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

describe("whether an image's text links to a star", () => {
  it("does when a link names one or several stars", () => {
    expect(
      linksToStars('Its light comes from <PhotographLink star="HD 46150">'),
    ).toBe(true);
    expect(
      linksToStars(
        'the brightest, <PhotographLink\n  star="HD 46150, HD 46223"\n>two</PhotographLink>',
      ),
    ).toBe(true);
  });

  it("doesn't when its links name only objects or the galaxies behind", () => {
    expect(
      linksToStars(
        '<PhotographLink object="NGC 5474">one</PhotographLink> and <PhotographLink behind>more</PhotographLink>',
      ),
    ).toBe(false);
    expect(linksToStars("A star chosen in the 3D view.")).toBe(false);
    expect(linksToStars(undefined)).toBe(false);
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
    x: new Float32Array([100, 150, 60]),
    y: new Float32Array([100, 80, 40]),
  };
  const details = [
    { gaia: "1", simbad: "HD 46150" },
    { gaia: "2", simbad: "ksi Per", alias: "Menkib" },
    { gaia: "3" },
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
});
