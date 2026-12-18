import { describe, expect, it } from "vitest";
import { galaxyClassification } from "./stellar-distance";

describe("galaxyClassification", () => {
  const source = { gaia: "1", kind: "QSO", parallaxError: 0.125 };

  it("questions a galaxy identification when the parallax reaches three times its uncertainty", () => {
    expect(galaxyClassification({ ...source, parallax: 0.374 })?.status).toBe(
      "confirmed",
    );
    expect(galaxyClassification({ ...source, parallax: 0.375 })?.status).toBe(
      "conflicting",
    );
  });

  it("distinguishes uncertain SIMBAD identifications even without a parallax", () => {
    expect(galaxyClassification({ ...source, kind: "AGN" })?.status).toBe(
      "confirmed",
    );
    expect(galaxyClassification({ ...source, kind: "AG?" })?.status).toBe(
      "possible",
    );
    expect(galaxyClassification({ ...source, kind: "*" })).toBeUndefined();
  });
});
