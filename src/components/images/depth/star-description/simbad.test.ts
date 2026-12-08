import { describe, expect, it } from "vitest";
import { measurementsOf } from "./measurements";
import { nameOf } from "./simbad";
import { extraSentence, placed, said, star } from "./test-helpers";

describe("a star's name", () => {
  it("calls a star by its SIMBAD name once SIMBAD lists it in at least 10 papers", () => {
    expect(nameOf({ gaia: "1", simbad: "HD 46150", papers: 180 })).toBe(
      "HD 46150",
    );
    expect(nameOf({ gaia: "1", simbad: "HD 259135", papers: 10 })).toBe(
      "HD 259135",
    );
    expect(
      nameOf({ gaia: "1", simbad: "TYC 154-2153-1", papers: 9 }),
    ).toBeUndefined();
  });

  it("never calls a star by its Gaia DR3 name", () => {
    expect(
      nameOf({
        gaia: "3131777319158582272",
        simbad: "Gaia DR3 3131777319158582272",
        papers: 25,
      }),
    ).toBeUndefined();
  });

  it("lists SIMBAD's name in the details only when the heading doesn't give it", () => {
    expect(
      measurementsOf(star({ simbad: "HD 46150", papers: 180 })).simbad,
    ).toBeUndefined();
    expect(
      measurementsOf(star({ simbad: "TYC 154-2153-1", papers: 3 })).simbad,
    ).toBe("TYC 154-2153-1");
    expect(
      measurementsOf(
        star({ simbad: "Gaia DR3 3131777319158582272", papers: 2 }),
      ).simbad,
    ).toBeUndefined();
  });
});

describe("a galaxy in SIMBAD", () => {
  const unmeasured = { parallax: 0.04, parallaxError: 0.21 };

  it("is described as a galaxy, whose distance doesn't apply", () => {
    const galaxy = star({ kind: "G", ...unmeasured });
    expect(said(galaxy).kind).toMatch(/galaxy/);
    expect(placed(galaxy)).toBe("distance doesn't apply");
  });

  it("is described as possibly a galaxy when SIMBAD isn't sure", () => {
    const galaxy = said(star({ kind: "G?", ...unmeasured }));
    expect(galaxy.kind).toMatch(/possibly/i);
    expect(galaxy.where).toMatch(/possibly/);
  });

  it("is described as a galaxy when Gaia measured no parallax at all", () => {
    expect(placed(star({ kind: "QSO" }))).toBe("distance doesn't apply");
  });

  it("isn't called a hot star", () => {
    expect(
      extraSentence(star({ kind: "G", ...unmeasured, temperature: 11_500 })),
    ).toBeUndefined();
  });

  it("isn't described as a star even when Gaia saw its brightness change", () => {
    const varying = star({ kind: "G", ...unmeasured, variable: "ECL" });
    expect(extraSentence(varying)).toBeUndefined();
    expect(measurementsOf(varying).variable).toMatch(/eclipsing/);
  });

  it("isn't called a hot star when SIMBAD isn't sure it's a galaxy", () => {
    expect(
      extraSentence(star({ kind: "G?", ...unmeasured, temperature: 11_500 })),
    ).toBeUndefined();
  });

  it("is described as a star when Gaia's parallax puts it inside the Milky Way", () => {
    const nearby = star({ kind: "G", parallax: 0.66, parallaxError: 0.03 });
    expect(said(nearby).kind).toBeUndefined();
    expect(placed(nearby)).toBe("in front");
  });

  it("can be called a hot star when Gaia's parallax puts it inside the Milky Way", () => {
    expect(
      extraSentence(
        star({
          kind: "G",
          parallax: 0.66,
          parallaxError: 0.03,
          temperature: 11_500,
        }),
      ),
    ).toBe("hot");
  });
});
