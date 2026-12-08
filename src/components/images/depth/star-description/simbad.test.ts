import { describe, expect, it } from "vitest";
import { measurementsOf } from "./measurements";
import { nameOf } from "./simbad";
import { extraSentence, placed, said, star } from "./test-helpers";

describe("a star's name", () => {
  const named = (simbad: string) => nameOf({ gaia: "1", simbad });

  it.each([
    "HD 46612",
    "HD 259171",
    "BD+05 1294",
    "LS VI +04 12",
    "ALS 15339",
    "GGA 399",
    "AS 130",
    "C* 536",
    "12 Mon",
    "V578 Mon",
    "CT Mon",
    "NGC 2244 173",
    "NGC 2244 PS 129",
  ])("calls a star by a name people can say, such as %s", (name) => {
    expect(named(name)).toBe(name);
  });

  it("calls a star by its name however few papers mention it", () => {
    expect(nameOf({ gaia: "1", simbad: "HD 259171", papers: 1 })).toBe(
      "HD 259171",
    );
    expect(nameOf({ gaia: "1", simbad: "HD 259135" })).toBe("HD 259135");
  });

  it.each([
    "2MASS J06342465+0449296",
    "GES J06314589+0444117",
    "ZTF J063046.71+045921.6",
    "CXOU J063155.2+045635",
    "WISE J063202.20+045835.6",
    "LAMOST J063040.98+052654.1",
    "ATO J098.5823+05.2595",
    "LSPM J0628+0540",
    "IRAS 06314+0533",
    "MIRES G206.5576-02.6491",
  ])("doesn't call a star by a name built from its position, %s", (name) => {
    expect(named(name)).toBeUndefined();
  });

  it.each([
    "Gaia DR3 3131777319158582272",
    "Gaia DR2 3131281336338484864",
    "TYC 141-897-1",
    "GSC 00154-00628",
    "UCAC4 473-020351",
    "G 108-11",
  ])("doesn't call a star by a survey number, %s", (name) => {
    expect(named(name)).toBeUndefined();
  });

  it.each([
    "[BNM2013] 66.04 394",
    "[MSP2019] NGC2244 751",
    "[BMR2007] J097.9732+04.9440",
    "[SSF2013] I6",
  ])(
    "doesn't call a star by a number from one paper's own list, %s",
    (name) => {
      expect(named(name)).toBeUndefined();
    },
  );

  it("lists SIMBAD's name in the details only when the heading doesn't give it", () => {
    expect(measurementsOf(star({ simbad: "HD 46150" })).simbad).toBeUndefined();
    expect(
      measurementsOf(star({ simbad: "2MASS J06342465+0449296" })).simbad,
    ).toBe("2MASS J06342465+0449296");
    expect(measurementsOf(star({ simbad: "TYC 141-897-1" })).simbad).toBe(
      "TYC 141-897-1",
    );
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
