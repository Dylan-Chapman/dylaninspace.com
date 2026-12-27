import { describe, expect, it } from "vitest";
import { measurementsOf } from "./measurements";
import { extraSentence, placed, said, star } from "./test-helpers";

describe("how Gaia saw a star's brightness change", () => {
  it("describes eclipses alongside a hot star’s temperature", () => {
    const eclipsing = star({ temperature: 15_000, variable: "ECL" });
    expect(extraSentence(eclipsing)).toBe("brightness changes");
    expect(said(eclipsing).nature).toContain("three times");
    expect(measurementsOf(eclipsing).variable).toMatch(/eclipsing/);
  });

  it("describes variability even for an O star", () => {
    expect(
      extraSentence(star({ spectralType: "O7V", variable: "BE|GCAS|SDOR|WR" })),
    ).toBe("brightness changes");
  });

  it("gives a typical timescale for HD 46202 without claiming a measured period", () => {
    const { nature, behavior } = said(
      star({ spectralType: "O9.2V", kind: "bC*", variable: "BCEP" }),
    );
    expect(nature).toContain("spectrum");
    expect(behavior).toContain("typically");
    expect(behavior).toContain("hours");
  });

  it("describes each kind of change in its own words", () => {
    const sentences = ["ECL", "RS", "CEP", "YSO"].map(
      (variable) => said(star({ variable })).behavior,
    );
    expect(new Set(sentences).size).toBe(sentences.length);
  });

  it("says plainly what a star does when SIMBAD is sure of the same kind", () => {
    const behavior = (kind: string, variable?: string) =>
      said(star({ kind, variable })).behavior;
    expect(behavior("EB*", "ECL")).toMatch(/^We see the pair dim/);
    expect(behavior("EB*")).toBe(behavior("EB*", "ECL"));
    expect(behavior("EB?", "ECL")).toContain("as if");
    expect(behavior("SB*", "ECL")).toContain("as if");
  });

  it("says both when Gaia saw a star of a known kind vary like another", () => {
    expect(said(star({ kind: "EB*", variable: "RS" })).behavior).toBe(
      "We see the pair dim each time one star passes in front of the other. Gaia’s readings look more like those of a star with large spots.",
    );
  });

  it("says one thing when Gaia's kind has the same cause, or is only more exact", () => {
    const behavior = (kind: string, variable: string) =>
      said(star({ kind, variable })).behavior;
    expect(behavior("BY*", "SOLAR_LIKE")).toBe(behavior("BY*", "RS"));
    expect(behavior("Pu*", "DSCT|GDOR|SXPHE")).toBe(
      "It pulses gently, typically over hours or days.",
    );
  });

  it("names a kind Gaia gives under several names at once", () => {
    const variable = measurementsOf(
      star({ variable: "DSCT|GDOR|SXPHE" }),
    ).variable;
    expect(variable).toBeDefined();
    expect(variable).not.toContain("DSCT");
  });

  it("says only that the brightness changed for a kind the panel doesn't know", () => {
    const unknown = star({ variable: "RCB" });
    expect(extraSentence(unknown)).toBe("brightness changes");
    expect(measurementsOf(unknown).variable).toBe("RCB");
  });

  it("describes a galaxy's bright center where the distance would be", () => {
    const center = star({ variable: "AGN" });
    expect(placed(center)).toBe("distance doesn't apply");
    expect(extraSentence(center)).toBeUndefined();
  });

  it("doesn't call a galaxy's bright center a hot star", () => {
    expect(
      extraSentence(star({ temperature: 12_000, variable: "AGN" })),
    ).toBeUndefined();
  });
});
