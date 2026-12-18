import { describe, expect, it } from "vitest";
import { lookUp, measurementsOf } from "./measurements";
import { star } from "./test-helpers";

describe("the details", () => {
  it("lists nothing for an image without star details", () => {
    expect(measurementsOf(star())).toEqual({});
  });

  it("links to SIMBAD only for a star SIMBAD lists", () => {
    const gaia = "3131777319158582272";
    expect(lookUp({ gaia })).toEqual({
      gaia: `https://vizier.cfa.harvard.edu/viz-bin/VizieR-5?-source=I/355/gaiadr3&Source=${gaia}`,
      simbad: undefined,
    });
    expect(lookUp({ gaia, simbad: "HD 46150" }).simbad).toBe(
      `https://simbad.cfa.harvard.edu/simbad/sim-id?Ident=Gaia%20DR3%20${gaia}`,
    );
  });
});

it("explains a clear luminosity class alongside the original spectrum", () => {
  for (const [spectralType, meaning] of [
    ["O5V((f))z", "main sequence"],
    ["O7.5III(n)((f))", "giant"],
    ["A0Iab", "supergiant"],
    ["A1V(Sr)Si", "main sequence"],
    ["A1IVSrSi", "subgiant"],
    ["A2IV(Sr)", "subgiant"],
    ["F0II", "bright giant"],
    ["K2IV", "subgiant"],
  ]) {
    expect(measurementsOf(star({ spectralType })).spectralType).toBe(
      spectralType + " (" + meaning + ")",
    );
  }
});
it("leaves incomplete, uncertain and composite types as listed", () => {
  for (const spectralType of [
    "K0",
    "B5:III",
    "A2IV-V",
    "A2IV(Sr)?",
    "A1IVSrSi+G5V",
    "A1V(Sr",
    "G5V:",
    "B0V+B1V",
    "DA",
    "M5III?",
  ])
    expect(measurementsOf(star({ spectralType })).spectralType).toBe(
      spectralType,
    );
});
it("gives an angular rate and a trimmed range, without implying a period", () => {
  const rows = measurementsOf(
    star({ properMotion: 2204, brightnessRange: 24 }),
  );
  expect(measurementsOf(star({ properMotion: 1010 })).properMotion).toContain(
    "1 arcsecond a year",
  );
  expect(rows.properMotion).toContain("2.2 arcseconds a year");
  expect(rows.brightnessRange).toMatch(/0.24 mag.*5%.*5%/);
});
