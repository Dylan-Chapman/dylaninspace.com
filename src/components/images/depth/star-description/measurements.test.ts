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
