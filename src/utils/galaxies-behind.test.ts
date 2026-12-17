import { describe, expect, it } from "vitest";
import {
  behindInWords,
  formatYearRange,
  formatYears,
  galaxyBehindInView,
  inViewAndBehind,
  keepingHidden,
  seenAsItWas,
  shownBehind,
  withHidden,
  type GalaxyBehind,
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
    ra: 210,
    dec: 54,
    major: 0.41,
    redshift: 0.06812,
    lightTravelYears: 930_000_000,
  };

  it("is marked as behind, so the viewer names it only when pointed at", () => {
    const shown = galaxyBehindInView(galaxy, pinwheel, solve);
    expect(shown.behind).toBe(true);
    expect(shown.name).toBe("PGC 214207");
    expect(shown.kind).toBe("Distant galaxy");
  });

  it("lists its size on the sky and its redshift to two figures", () => {
    const { details } = galaxyBehindInView(galaxy, pinwheel, solve);
    expect(details).toEqual({ onSky: "0.41′", redshift: "0.068" });
  });

  it("says when its size is estimated from SDSS", () => {
    const { details } = galaxyBehindInView(
      { ...galaxy, sizeFrom: "SDSS" },
      pinwheel,
      solve,
    );
    expect(details.onSky).toBe("0.41′, estimated from SDSS");
  });

  it("gets a round outline when SIMBAD lists no extent across", () => {
    const { outline } = galaxyBehindInView(galaxy, pinwheel, solve);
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

  it("hides the galaxy called by that name, and only it", () => {
    const galaxies = withHidden([galaxy("A"), galaxy("B")], "B", true);
    expect(galaxies?.map((it) => it.hidden)).toEqual([undefined, true]);
  });

  it("shows a hidden galaxy again by taking the mark away", () => {
    const [shown] = withHidden([galaxy("A", true)], "A", false)!;
    expect(shown).not.toHaveProperty("hidden");
  });

  it("leaves the hidden galaxies out of those the site shows", () => {
    const galaxies = [galaxy("A"), galaxy("B", true), galaxy("C")];
    expect(shownBehind(galaxies).map((it) => it.simbad)).toEqual(["A", "C"]);
  });

  it("changes nothing when no galaxy is called that", () => {
    expect(withHidden([galaxy("A")], "C", true)).toBeUndefined();
  });

  it("keeps hidden the galaxies found again that were hidden before", () => {
    const found = keepingHidden(
      [galaxy("A"), galaxy("B")],
      [galaxy("A", true), galaxy("C", true)],
    );
    expect(found.map((it) => it.hidden)).toEqual([true, undefined]);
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
