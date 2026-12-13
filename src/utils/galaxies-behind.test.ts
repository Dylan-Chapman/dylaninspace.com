import { describe, expect, it } from "vitest";
import {
  formatYears,
  galaxyBehindInView,
  keepingHidden,
  lightTravelText,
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

describe("how long a galaxy's light has traveled", () => {
  it("is compared with light from the photographed object", () => {
    expect(lightTravelText(961_000_000, pinwheel)).toBe(
      "Its light has been on its way to us for about 960 million years, about 40 times as long as light from the Pinwheel Galaxy.",
    );
  });

  it("says a small number of times in words", () => {
    expect(lightTravelText(97_000_000, pinwheel)).toBe(
      "Its light has been on its way to us for about 97 million years, about four times as long as light from the Pinwheel Galaxy.",
    );
  });

  it("is given alone when the entry gives no distance", () => {
    expect(lightTravelText(3_040_000_000, { name: "the Pinwheel" })).toBe(
      "Its light has been on its way to us for about 3 billion years.",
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
