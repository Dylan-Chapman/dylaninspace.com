import { describe, expect, it } from "vitest";
import { measurementsOf } from "./measurements";
import { nameOf } from "./simbad";
import { extraSentence, placed, said, star } from "./test-helpers";

describe("a star's name", () => {
  it("calls a star by its main name in SIMBAD when people can say it", () => {
    expect(nameOf({ gaia: "1", simbad: "V578 Mon" })).toBe("V578 Mon");
    expect(nameOf({ gaia: "1", simbad: "NGC 2244 173" })).toBe("NGC 2244 173");
  });

  it("calls a star by its name however few papers mention it", () => {
    expect(nameOf({ gaia: "1", simbad: "HD 259171", papers: 1 })).toBe(
      "HD 259171",
    );
    expect(nameOf({ gaia: "1", simbad: "HD 259135" })).toBe("HD 259135");
  });

  it("doesn't call a star by a main name no one would say", () => {
    expect(
      nameOf({ gaia: "1", simbad: "2MASS J06342465+0449296" }),
    ).toBeUndefined();
    expect(nameOf({ gaia: "1", simbad: "TYC 141-897-1" })).toBeUndefined();
  });

  it("calls a star whose main name no one would say by another of its names", () => {
    expect(
      nameOf({ gaia: "1", simbad: "IRAS 06291+0456", alias: "NGC 2244 131" }),
    ).toBe("NGC 2244 131");
  });

  it("calls a star by its main name when people can say it, even if it has another", () => {
    expect(nameOf({ gaia: "1", simbad: "HD 46150", alias: "V999 Mon" })).toBe(
      "HD 46150",
    );
  });

  it("calls a star nothing when SIMBAD doesn't list it", () => {
    expect(nameOf({ gaia: "1" })).toBeUndefined();
    expect(nameOf(undefined)).toBeUndefined();
  });

  it("lists SIMBAD's name in the details only when the heading doesn't give it", () => {
    expect(measurementsOf(star({ simbad: "HD 46150" })).simbad).toBeUndefined();
    expect(
      measurementsOf(star({ simbad: "2MASS J06342465+0449296" })).simbad,
    ).toBe("2MASS J06342465+0449296");
    expect(measurementsOf(star({ simbad: "TYC 141-897-1" })).simbad).toBe(
      "TYC 141-897-1",
    );
  });

  it("lists SIMBAD's main name in the details when the heading gives another of its names", () => {
    expect(
      measurementsOf(star({ simbad: "IRAS 06291+0456", alias: "NGC 2244 131" }))
        .simbad,
    ).toBe("IRAS 06291+0456");
  });

  it("doesn't list a Gaia name in the details when it repeats the Gaia DR3 number", () => {
    expect(
      measurementsOf(star({ simbad: "Gaia DR3 3131777319158582272" })).simbad,
    ).toBeUndefined();
    expect(
      measurementsOf(star({ simbad: "Gaia DR2 3131777319158582272" })).simbad,
    ).toBeUndefined();
    expect(
      measurementsOf(star({ simbad: "Gaia DR2 3131281336338484864" })).simbad,
    ).toBe("Gaia DR2 3131281336338484864");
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
