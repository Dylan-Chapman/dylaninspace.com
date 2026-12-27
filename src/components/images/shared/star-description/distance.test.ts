import { describe, expect, it } from "vitest";
import { distanceCertainty, distanceTag, roughly, whereIs } from "./distance";
import {
  distanceKnown,
  placed,
  said,
  star,
  wellMeasured,
} from "./test-helpers";

describe("where a star is", () => {
  it("says how far it is in front of the photographed object", () => {
    const where = said(star({ ...wellMeasured })).where;
    expect(placed(star({ ...wellMeasured }))).toBe("in front");
    expect(where).toContain("1,520");
    expect(where).toContain("3,700");
  });

  it("doesn't say how far it is from the object when its own distance is only rough", () => {
    const rough = star(
      { parallax: 0.2, parallaxError: 0.1 },
      { likely: 7900, nearest: 6800, farthest: 9100 },
    );
    expect(said(rough).where).toBe(
      "Roughly 8,000 light-years away, behind the Rosette Nebula.",
    );
  });

  it("rounds how far it is from the object no finer than the object's distance is known", () => {
    const rosette = {
      distance: 5200,
      name: "the Rosette Nebula",
      galaxy: false,
    };
    const near = { likely: 4870, nearest: 4860, farthest: 4880 };
    expect(whereIs(star(undefined, near), rosette)).toContain(
      "300 light-⁠years in front of",
    );
  });

  it("says a star may be in or near the object when they're closer than that", () => {
    const rosette = {
      distance: 5200,
      name: "the Rosette Nebula",
      galaxy: false,
    };
    const near = { likely: 5160, nearest: 5150, farthest: 5170 };
    expect(whereIs(star(undefined, near), rosette)).toContain(
      "possibly in or near the Rosette Nebula",
    );
  });

  it("measures from the nearer or farther of several objects, not from between them", () => {
    const pair = {
      distance: 6900,
      between: [6500, 7300] as [number, number],
      name: "the Spider and the Fly",
      galaxy: false,
    };
    const at = (likely: number) =>
      whereIs(
        star(undefined, {
          likely,
          nearest: likely - 10,
          farthest: likely + 10,
        }),
        pair,
      );
    expect(at(6000)).toContain("500 light-\u2060years in front of");
    expect(at(7800)).toContain("500 light-\u2060years behind");
    expect(at(6800)).toContain("possibly in or near");
  });

  it("rounds both distances as coarsely as the star's distance is uncertain", () => {
    const far = star(undefined, {
      likely: 7900,
      nearest: 6800,
      farthest: 9100,
    });
    expect(placed(far)).toBe("behind");
    expect(said(far).where).toContain("8,000");
    expect(said(far).where).toContain("3,000");
  });

  it("says a star in front of another galaxy is in our own galaxy, not that one", () => {
    const pinwheel = {
      distance: 21_000_000,
      name: "the Pinwheel Galaxy",
      galaxy: true,
    };
    const near = { likely: 23_000, nearest: 20_000, farthest: 26_000 };
    expect(whereIs(star(undefined, near), pinwheel)).toBe(
      "About 23,000 light-⁠years away, in the Milky Way.",
    );
  });

  it("says a star saved as a million light-years away is more than that", () => {
    const pinwheel = {
      distance: 21_000_000,
      name: "the Pinwheel Galaxy",
      galaxy: true,
    };
    const unknown = star(undefined, {
      likely: 1_000_000,
      nearest: 48_000,
      farthest: 1_000_000,
    });
    expect(whereIs(unknown, pinwheel)).toContain(
      "More than 1,000,000 light-⁠years away",
    );
    expect(distanceCertainty(unknown)).toContain(
      "more than 1,000,000 light-⁠years",
    );
  });

  it("says a star saved as a million light-years away is far behind a nebula, not how far", () => {
    const rosette = {
      distance: 5200,
      name: "the Rosette Nebula",
      galaxy: false,
    };
    const unknown = star(undefined, {
      likely: 1_000_000,
      nearest: 48_000,
      farthest: 1_000_000,
    });
    expect(whereIs(unknown, rosette)).toBe(
      "More than 1,000,000 light-⁠years away, far behind the Rosette Nebula.",
    );
  });

  it("says how far in front of a far-off cluster of our own galaxy a star is", () => {
    const cluster = { distance: 300_000, name: "NGC 2419", galaxy: false };
    const near = { likely: 23_000, nearest: 20_000, farthest: 26_000 };
    expect(whereIs(star(undefined, near), cluster)).toContain(
      "in front of NGC 2419",
    );
  });

  describe("when Gaia couldn't measure its distance", () => {
    const unmeasured = { parallax: 0.07, parallaxError: 0.16 };
    const between = (nearest: number, farthest: number) =>
      star(unmeasured, {
        likely: (nearest + farthest) / 2,
        nearest,
        farthest,
      });

    it("says so first, and gives the estimate's range rather than one distance", () => {
      const { where } = said(between(11_200, 23_100));
      expect(where).toMatch(/^Gaia couldn’t pin down/);
      expect(where).toContain("11,000 to 24,000 light-years");
      expect(where).not.toContain("17,000");
    });

    it("puts it in front of the object or behind it only when its whole range is", () => {
      expect(placed(between(11_200, 23_100))).toBe("behind");
      expect(placed(between(1200, 3100))).toBe("in front");
      expect(placed(between(3000, 9000))).toBe("as far as the object");
    });

    it("rounds its range outward, so it isn't said to be behind an object the range includes", () => {
      const near = { distance: 4600, name: "the nebula", galaxy: false };
      const { where } = said(between(4566, 9270));
      expect(where).toContain("4,500 to 9,300");
      expect(whereIs(between(4566, 9270), near)).toContain(
        "possibly in or near",
      );
      expect(whereIs(between(1250, 4540), near)).toContain("1,200 to 4,600");
      expect(whereIs(between(1250, 4540), near)).toContain(
        "possibly in or near",
      );
      expect(whereIs(between(4710, 9270), near)).toContain("behind");
    });

    it("gives the range once, in the summary", () => {
      expect(said(between(11_200, 23_100)).certainty).not.toContain("11,000");
    });
  });

  it("says it may be in or near the object when its range includes the object", () => {
    expect(
      placed(star(undefined, { likely: 5000, nearest: 4600, farthest: 5700 })),
    ).toBe("as far as the object");
  });

  it("gives the kind of star SIMBAD lists it as, and none for a plain star", () => {
    expect(said(star({ kind: "Y*O" })).kind).toMatch(/^A young star/);
    expect(said(star({ kind: "*" })).kind).toBeUndefined();
  });
});

describe("how well a star's distance is known", () => {
  const far = { likely: 7900, nearest: 6800, farthest: 9100 };
  const near = { likely: 312, nearest: 310, farthest: 314 };
  const precisely = { parallax: 10.45, parallaxError: 0.02 };

  it("says Gaia measured it well, with the dashed line's range", () => {
    const measured = star({ ...wellMeasured });
    expect(distanceKnown(measured)).toBe("well");
    expect(said(measured).certainty).toContain("1,480");
    expect(said(measured).certainty).toContain("1,570");
  });

  it("writes a short dashed line's ends to the light-year", () => {
    const certainty = said(
      star(
        { parallax: 7.95, parallaxError: 0.15 },
        { likely: 410, nearest: 402, farthest: 417 },
      ),
    ).certainty;
    expect(certainty).toContain("402");
    expect(certainty).toContain("417");
  });

  it("says how closely Gaia measured a distance known very precisely", () => {
    expect(distanceKnown(star(precisely, near))).toBe("precisely");
    expect(said(star(precisely, near)).certainty).toMatch(/\b10\b/);
  });

  it("warns about a poor fit first, even for a distance known precisely", () => {
    expect(distanceKnown(star({ ...precisely, ruwe: 1.9 }, near))).toBe(
      "poor fit",
    );
  });

  it("calls a fit poor only above a RUWE of 1.4", () => {
    expect(distanceKnown(star({ ...wellMeasured, ruwe: 1.4 }))).toBe("well");
    expect(distanceKnown(star({ ...wellMeasured, ruwe: 1.41 }))).toBe(
      "poor fit",
    );
  });

  it("says Gaia measured it only roughly", () => {
    expect(
      distanceKnown(
        star(
          { parallax: 0.42, parallaxError: 0.09 },
          { likely: 2300, nearest: 1930, farthest: 2800 },
        ),
      ),
    ).toBe("roughly");
  });

  it("says Gaia could only just measure it", () => {
    expect(
      distanceKnown(
        star(
          { parallax: 0.15, parallaxError: 0.09 },
          { likely: 4100, nearest: 2900, farthest: 6300 },
        ),
      ),
    ).toBe("only just");
  });

  it("says the distance was estimated when Gaia couldn't measure it", () => {
    const estimated = star({ parallax: 0.05, parallaxError: 0.12 }, far);
    expect(distanceKnown(estimated)).toBe("estimated");
    expect(said(estimated).certainty).toContain("color and brightness");
  });

  it("says the distance was estimated before warning about a poor fit", () => {
    const estimated = star(
      { parallax: -0.4, parallaxError: 0.6, ruwe: 1.65 },
      far,
    );
    const { certainty } = said(estimated);
    expect(certainty).toMatch(/estimate.*single star/);
    expect(certainty).toContain("fit a single star poorly");
  });

  it("leaves out color and brightness when the estimate didn't use them", () => {
    const fromParallax = star(
      { parallax: 0.05, parallaxError: 0.12, fromParallaxAlone: true },
      far,
    );
    expect(distanceKnown(fromParallax)).toBe("estimated");
    expect(said(fromParallax).certainty).not.toContain("color");
  });

  it("describes only the dashed line for an image without star details", () => {
    expect(distanceKnown(star(undefined, far))).toBe("range only");
  });
});

describe("roughly", () => {
  it("rounds to the nearest ten", () => {
    expect(roughly(2873)).toBe("2,870");
    expect(roughly(87)).toBe("90");
  });

  it("rounds to the nearest ten however small the uncertainty", () => {
    expect(roughly(2873, 4)).toBe("2,870");
  });

  it("rounds as coarsely as the uncertainty", () => {
    expect(roughly(2873, 150)).toBe("2,900");
    expect(roughly(12_345, 2500)).toBe("12,000");
  });

  it("never rounds past the number's own first digit", () => {
    expect(roughly(4300, 5000)).toBe("4,000");
    expect(roughly(4300, 50_000)).toBe("4,000");
  });

  it("rounds more finely when asked", () => {
    expect(roughly(87, 0, 1)).toBe("87");
    expect(roughly(2873, 0, 1)).toBe("2,873");
  });
});

describe("a star's tag", () => {
  it("gives its distance as coarsely as Gaia knows it", () => {
    const measured = { likely: 4512, nearest: 4400, farthest: 4700 };
    expect(distanceTag(star({ ...wellMeasured }, measured))).toBe("4,500 ly");
  });

  it("gives the range of an estimate, as the panel does", () => {
    const unmeasured = { parallax: 0.07, parallaxError: 0.16 };
    const estimate = { likely: 17_000, nearest: 11_200, farthest: 23_100 };
    expect(distanceTag(star(unmeasured, estimate))).toBe("11,000–24,000 ly");
    expect(
      distanceTag(
        star(unmeasured, {
          likely: 1_000_000,
          nearest: 48_000,
          farthest: 1_000_000,
        }),
      ),
    ).toBe("more than 48,000 ly");
  });
});
