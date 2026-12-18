import { describe, expect, it } from "vitest";
import { galaxyStatus } from "./stellar-distance";

describe("galaxyStatus", () => {
  const source = { gaia: "1", kind: "QSO", parallaxError: 0.125 };

  it("questions a galaxy identification when the parallax reaches three times its uncertainty", () => {
    expect(galaxyStatus({ ...source, parallax: 0.374 })).toBe("confirmed");
    expect(galaxyStatus({ ...source, parallax: 0.375 })).toBe("conflicting");
  });

  it("distinguishes uncertain SIMBAD identifications even without a parallax", () => {
    expect(galaxyStatus({ ...source, kind: "AGN" })).toBe("confirmed");
    expect(galaxyStatus({ ...source, kind: "AG?" })).toBe("possible");
    expect(galaxyStatus({ ...source, kind: "*" })).toBeUndefined();
  });
});
