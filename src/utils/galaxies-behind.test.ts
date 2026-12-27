import { describe, expect, it } from "vitest";
import {
  behindInWords,
  formatYearRange,
  formatYears,
  behindInView,
  inViewAndBehind,
  markingHidden,
  seenAsItWas,
  shareOfPresentAge,
  shownBehind,
  type GalaxyBehind,
  type QuasarBehind,
} from "./galaxies-behind.ts";
import type { PlateSolve } from "./stars.ts";

const pinwheel = { name: "the Pinwheel Galaxy", distance: 22_667_870 };

describe("a span of years", () => {
  it("is given to two figures, in millions or billions", () => {
    expect(formatYears(82_400_000)).toBe("82 million years");
    expect(formatYears(961_000_000)).toBe("960 million years");
    expect(formatYears(1_094_000_000)).toBe("1.1 billion years");
    expect(formatYears(3_040_000_000)).toBe("3 billion years");
  });
});

describe("how long ago we see a galaxy as it was", () => {
  it("is compared with the photographed object", () => {
    expect(seenAsItWas(961_000_000, pinwheel)).toBe(
      "We see it as it was roughly 960 million years ago, about 40 times as far into the past as the Pinwheel Galaxy.",
    );
  });

  it("says a small number of times in words", () => {
    expect(seenAsItWas(97_000_000, pinwheel)).toBe(
      "We see it as it was roughly 97 million years ago, about four times as far into the past as the Pinwheel Galaxy.",
    );
  });

  it("is given alone when the entry gives no distance", () => {
    expect(seenAsItWas(3_040_000_000, { name: "the Pinwheel" })).toBe(
      "We see it as it was roughly 3 billion years ago.",
    );
  });
});

describe("a galaxy behind in the viewer", () => {
  const solve: PlateSolve = {
    CRPIX1: 1000,
    CRPIX2: 750,
    CRVAL1: 210,
    CRVAL2: 54,
    CD1_1: -0.001,
    CD1_2: 0,
    CD2_1: 0,
    CD2_2: -0.001,
  };
  const galaxy: GalaxyBehind = {
    simbad: "2MASX J14042419+5456061",
    name: "PGC 214207",
    wikipedia: "PGC 214207",
    ra: 210,
    dec: 54,
    major: 0.41,
    redshift: 0.06812,
    lightTravelYears: 930_000_000,
  };

  it("is marked as behind, so the viewer names it only when pointed at", () => {
    const shown = behindInView(galaxy, pinwheel, solve);
    expect(shown.wikipedia).toBe(galaxy.wikipedia);
    expect(shown.behind).toBe(true);
    expect(shown.name).toBe("PGC 214207");
    expect(shown.kind).toBe("Distant galaxy");
  });

  it("leaves a common width ratio out of the summary", () => {
    expect(behindInView(galaxy, { ...pinwheel, major: 16.4 }, solve).text).toBe(
      seenAsItWas(galaxy.lightTravelYears, pinwheel),
    );
  });

  it("compares only apparent widths for galaxies far behind", () => {
    expect(
      behindInView(galaxy, { ...pinwheel, major: 41 }, solve).text,
    ).toContain("100 times the width");
    expect(
      behindInView({ ...galaxy, major: 4, minor: 1 }, pinwheel, solve).text,
    ).toContain("four times as long");
  });

  it("lists its size on the sky and its redshift to two figures", () => {
    const { details } = behindInView(galaxy, pinwheel, solve);
    expect(details).toEqual({ onSky: "0.41′", redshift: "0.068" });
  });

  it("says when its size is estimated from SDSS", () => {
    const { details } = behindInView(
      { ...galaxy, sizeFrom: "SDSS" },
      pinwheel,
      solve,
    );
    expect(details.onSky).toBe("0.41′, estimated from SDSS");
  });

  it("gets a round outline when SIMBAD lists no extent across", () => {
    const { outline } = behindInView(galaxy, pinwheel, solve);
    expect(outline.x).toBeCloseTo(1000);
    expect(outline.ry).toBe(outline.rx);
  });
});

describe("hiding a galaxy behind", () => {
  const galaxy = (simbad: string, hidden?: boolean): GalaxyBehind => ({
    simbad,
    name: simbad,
    ra: 210,
    dec: 54,
    major: 0.3,
    redshift: 0.07,
    lightTravelYears: 930_000_000,
    ...(hidden && { hidden }),
  });

  it("marks hidden the galaxies labels.json lists as hidden, and only them", () => {
    const galaxies = markingHidden(
      [galaxy("A"), galaxy("B"), galaxy("C")],
      ["B", "D"],
    );
    expect(galaxies.map((it) => it.hidden)).toEqual([
      undefined,
      true,
      undefined,
    ]);
  });

  it("marks none hidden when labels.json lists none", () => {
    expect(markingHidden([galaxy("A")])).toEqual([galaxy("A")]);
  });

  it("leaves the hidden galaxies out of those the site shows", () => {
    const galaxies = [galaxy("A"), galaxy("B", true), galaxy("C")];
    expect(shownBehind(galaxies).map((it) => it.simbad)).toEqual(["A", "C"]);
  });
});

describe("the galaxies behind in In the sky", () => {
  const travelled = (lightTravelYears: number): GalaxyBehind => ({
    simbad: String(lightTravelYears),
    name: String(lightTravelYears),
    ra: 210,
    dec: 54,
    major: 0.3,
    redshift: 0.07,
    lightTravelYears,
  });

  it("gives a range of years in one unit once", () => {
    expect(formatYearRange(82_400_000, 110_000_000)).toBe(
      "82 to 110 million years",
    );
    expect(formatYearRange(83_200_000, 1_190_000_000)).toBe(
      "83 million to 1.2 billion years",
    );
    expect(formatYearRange(960_000_000, 961_000_000)).toBe("960 million years");
  });

  it("counts the galaxies and gives the range of how long ago we see them as they were", () => {
    const galaxies = [travelled(83_200_000), travelled(1_190_000_000)];
    expect(behindInWords(galaxies, pinwheel)).toBe(
      "Far behind the Pinwheel Galaxy are two galaxies, seen as they were roughly 83 million to 1.2 billion years ago.",
    );
  });

  it("calls them more galaxies after the sentence about the other objects", () => {
    expect(behindInWords([travelled(961_000_000)], pinwheel, true)).toBe(
      "Far behind the Pinwheel Galaxy is one more galaxy, seen as it was roughly 960 million years ago.",
    );
  });

  it("stands alone when the entry lists no other objects, leaving out those hidden", () => {
    const hidden = { ...travelled(3_040_000_000), hidden: true };
    const text = inViewAndBehind(
      [],
      [travelled(961_000_000), hidden],
      pinwheel,
    );
    expect(text).toBe(
      "Far behind the Pinwheel Galaxy is a galaxy, seen as it was roughly 960 million years ago.",
    );
  });
});

describe("a quasar behind", () => {
  const quasar = (lightTravelYears: number): QuasarBehind => ({
    simbad: "QSO B1400+5409",
    name: "QSO B1400+5409",
    ra: 210,
    dec: 54,
    redshift: 1.42229,
    lightTravelYears,
    quasar: { magnitude: 17.5, color: 0.4 },
  });
  const solve: PlateSolve = {
    CRPIX1: 1000,
    CRPIX2: 750,
    CRVAL1: 210,
    CRVAL2: 54,
    CD1_1: -0.001,
    CD1_2: 0,
    CD2_1: 0,
    CD2_2: -0.001,
  };
  const galaxy: GalaxyBehind = {
    simbad: "A",
    name: "A",
    ra: 210,
    dec: 54,
    major: 0.3,
    redshift: 0.07,
    lightTravelYears: 961_000_000,
  };

  it("is shown with its light and no size, and named only when pointed at", () => {
    const shown = behindInView(quasar(9_300_000_000), pinwheel, solve);
    expect(shown.kind).toBe("Quasar");
    expect(shown.behind).toBe(true);
    expect(shown.quasar).toEqual({ magnitude: 17.5, color: 0.4 });
    expect(shown.details).toEqual({ redshift: "1.4" });
  });

  it("says how old the universe was, rather than comparing it with the photographed object", () => {
    const { text } = behindInView(quasar(9_900_000_000), pinwheel, solve);
    expect(text).toMatch(
      /^We see it as it was roughly 9\.9 billion years ago, when the universe was less than a third of its present age\. /,
    );
    expect(text).not.toContain("Pinwheel");
  });

  it("gives the universe's age then as the nearest plain fraction", () => {
    expect(shareOfPresentAge(4_800_000_000)).toBe(
      "about two-thirds of its present age",
    );
    expect(shareOfPresentAge(9_320_000_000)).toBe(
      "about a third of its present age",
    );
    expect(shareOfPresentAge(11_160_000_000)).toBe(
      "about a fifth of its present age",
    );
  });

  it("leaves the universe's age out when it was nearly what it is now", () => {
    expect(shareOfPresentAge(500_000_000)).toBeUndefined();
  });

  it("gets a ring around a point about as small as a star", () => {
    const { outline } = behindInView(quasar(9_300_000_000), pinwheel, solve);
    expect(outline.rx).toBeGreaterThan(0);
    expect(outline.rx).toBeLessThan(1);
  });

  it("is counted after the galaxies, in a sentence of its own", () => {
    const text = inViewAndBehind(
      [],
      [galaxy, quasar(4_800_000_000), quasar(10_600_000_000)],
      pinwheel,
    );
    expect(text).toBe(
      "Far behind the Pinwheel Galaxy is a galaxy, seen as it was roughly 960 million years ago. There are also two quasars, the bright centers of galaxies, seen as they were roughly 4.8 to 11 billion years ago.",
    );
  });

  it("is said to be far behind when no galaxies are", () => {
    expect(inViewAndBehind([], [quasar(9_300_000_000)], pinwheel)).toBe(
      "Far behind the Pinwheel Galaxy is a quasar, the bright center of a galaxy, seen as it was roughly 9.3 billion years ago.",
    );
  });
});
