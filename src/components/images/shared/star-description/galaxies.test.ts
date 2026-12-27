import { describe, expect, it } from "vitest";
import { measurementsOf } from "./measurements";
import { extraSentence, placed, said, star } from "./test-helpers";

describe("a galaxy in SIMBAD", () => {
  const unmeasured = { parallax: 0.04, parallaxError: 0.21 };

  it("is described as a galaxy, whose distance doesn't apply", () => {
    const galaxy = star({ kind: "G", ...unmeasured });
    expect(said(galaxy).kind).toMatch(/galaxy/);
    expect(placed(galaxy)).toBe("distance doesn't apply");
  });

  it("recognizes NGC 5473 in the Pinwheel photograph as a galaxy in a group", () => {
    const galaxy = star({
      simbad: "NGC 5473",
      kind: "GiG",
      parallax: -0.237,
      parallaxError: 0.266,
    });
    expect(said(galaxy).kind).toMatch(/galaxy/);
    expect(placed(galaxy)).toBe("distance doesn't apply");
    expect(said(galaxy).certainty).toBeUndefined();
  });

  it.each(["LSB", "bCG", "H2G", "GiP", "GiC", "BiC"])(
    "recognizes a galaxy listed as %s",
    (kind) => {
      const galaxy = star({ kind, ...unmeasured });
      expect(said(galaxy).kind).toBe("A galaxy");
      expect(placed(galaxy)).toBe("distance doesn't apply");
    },
  );

  it("is described as possibly a galaxy when SIMBAD isn't sure", () => {
    const galaxy = said(star({ kind: "G?", ...unmeasured }));
    expect(galaxy.kind).toMatch(/possibly/i);
    expect(galaxy.where).toMatch(/may be/);
    expect(galaxy.certainty).toBeUndefined();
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
