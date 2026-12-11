import { describe, expect, it } from "vitest";
import { bestAlias, iauName, simbadName } from "./simbad-names.ts";

describe("simbadName", () => {
  it("removes the mark SIMBAD puts before a star's name", () => {
    expect(simbadName("*  12 Mon")).toBe("12 Mon");
    expect(simbadName("V* V578 Mon")).toBe("V578 Mon");
    expect(simbadName("EM* LkHA 1")).toBe("LkHA 1");
    expect(simbadName("NAME Rosette HH1")).toBe("Rosette HH1");
  });

  it("removes the mark before a cluster member's name and writes it with single spaces", () => {
    expect(simbadName("Cl* NGC 2244    PS   129")).toBe("NGC 2244 PS 129");
  });

  it("keeps C*, the catalog of carbon stars, as part of the name", () => {
    expect(simbadName("C* 1234")).toBe("C* 1234");
  });
});

describe("bestAlias", () => {
  it("prefers a proper name to any other", () => {
    expect(bestAlias(["HH  889", "V* V999 Mon", "NAME Rosette HH1"])).toBe(
      "Rosette HH1",
    );
  });

  it("prefers a Bayer or Flamsteed name to a variable star's name", () => {
    expect(bestAlias(["V* V999 Mon", "*  12 Mon"])).toBe("12 Mon");
  });

  it("prefers a variable star's name to an HD number", () => {
    expect(bestAlias(["HD 259210", "V* V578 Mon"])).toBe("V578 Mon");
  });

  it("prefers an HD number to a star's number in a cluster", () => {
    expect(bestAlias(["NGC  2244   131", "HD 259210"])).toBe("HD 259210");
  });

  it("prefers a star's number in a cluster to a name in any other catalog", () => {
    expect(bestAlias(["2E  1672", "Cl* NGC 2244    CDZ     250"])).toBe(
      "NGC 2244 CDZ 250",
    );
  });

  it.each([
    ["TYC 141-143-1", ["AG+05  797", "PPM 150693"]],
    ["G 108-11", ["NLTT 16654"]],
    ["2MASS J06342882+0431039", ["TASS4 663391", "UBV M  31763"]],
    ["IRAS 06311+0418", ["CGCS  6164", "OGLE GD-LPV-91"]],
    ["UCAC4 477-021542", ["** SLE  300A", "SAO 114047", "GCRV 57719"]],
  ])(
    "gives %s no other name when its others come only from catalogs that list stars by number",
    (_, others) => {
      expect(bestAlias(others)).toBeUndefined();
    },
  );

  it("calls IRAS 06291+0456 by its shortest number in NGC 2244's catalogs", () => {
    expect(
      bestAlias([
        "IRAS 06291+0456",
        "Cl* NGC 2244     PS     151",
        "Cl* NGC 2244     VS      21",
        "Cl* NGC 2244   JOHN      46",
        "NGC  2244   131",
        "UBV M  31764",
        "Cl* NGC 2244    CDZ     308",
        "[OSP2002] 64",
      ]),
    ).toBe("NGC 2244 131");
  });

  it("chooses the first in alphabetical order among names of the same kind and length", () => {
    expect(
      bestAlias(["Cl* NGC 2244     HG    1259", "Cl* NGC 2244    CDZ     175"]),
    ).toBe("NGC 2244 CDZ 175");
  });

  it("chooses nothing when none of the names can be said", () => {
    expect(
      bestAlias([
        "2MASS J06314391+0502389",
        "TYC  150-1919-1",
        "[BNM2013] 66.04 394",
      ]),
    ).toBeUndefined();
    expect(bestAlias([])).toBeUndefined();
  });
});

describe("iauName", () => {
  it("finds a star's name in the IAU's catalog among its names in SIMBAD", () => {
    expect(
      iauName(["* ksi Per", "NAME Menkhib", "*  46 Per", "NAME Menkib"]),
    ).toBe("Menkib");
  });

  it("gives nothing when none of a star's proper names is in the IAU's catalog", () => {
    expect(iauName(["NAME Menkhib", "NAME Rosette HH1"])).toBeUndefined();
    expect(iauName(["* ksi Per", "HD 24912"])).toBeUndefined();
  });

  it("takes only a proper name, not another kind of name that matches one", () => {
    expect(iauName(["V* Algol"])).toBeUndefined();
  });
});
