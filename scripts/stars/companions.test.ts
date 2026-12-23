import { describe, expect, it } from "vitest";
import { skyToPixel } from "../../src/utils/stars.ts";
import type { FetchedStar } from "./build-stars.ts";
import {
  findPair,
  isRelated,
  recordCompanions,
  type PairRow,
} from "./companions.ts";

// Two arcseconds to a pixel, with north up and east to the left.
const solve = {
  CRPIX1: 500,
  CRPIX2: 500,
  CRVAL1: 80,
  CRVAL2: 34,
  CD1_1: -2 / 3600,
  CD1_2: 0,
  CD2_1: 0,
  CD2_2: -2 / 3600,
  NAXIS1: 1000,
  NAXIS2: 1000,
};

const star = (
  magnitude: number,
  details: Partial<FetchedStar["details"]> = {},
  [east, north] = [0, 0],
): FetchedStar => {
  const [x, y] = skyToPixel(
    solve,
    80 + east / 3600 / Math.cos((34 * Math.PI) / 180),
    34 + north / 3600,
  );
  return {
    x,
    y,
    magnitude,
    color: null,
    distance: 235,
    nearest: 234,
    farthest: 236,
    details: { gaia: "182009826266321792", ...details },
  };
};

const pair = (changes: Partial<PairRow> = {}): PairRow => ({
  _RAJ2000: 80,
  _DEJ2000: 34,
  pa2: 90,
  sep2: 10,
  mag1: 6.5,
  mag2: 12.5,
  Notes: null,
  ...changes,
});

describe("finding a pair's stars", () => {
  const first = star(6.4);
  const second = star(12, {}, [10, 0]);

  it("finds the second star the listed distance and direction from the first", () => {
    const north = star(12, {}, [0, 10]);
    expect(findPair(pair(), [first, north, second], solve)).toEqual({
      first,
      second,
    });
  });

  it("doesn't take a star of another brightness for the second", () => {
    const faint = star(17, {}, [10, 0]);
    expect(findPair(pair(), [first, faint], solve)).toEqual({ first });
  });

  it("gives only the first when Gaia saw the two as one star", () => {
    expect(findPair(pair({ sep2: 0.6 }), [first], solve)).toEqual({ first });
  });

  it("finds a nearby star that has moved since the catalog's positions", () => {
    // HD 35681 moves 0.2 arcseconds a year, so 3.4 from 2000 to 2016.
    const moved = star(6.3, {}, [0.3, -3.35]);
    expect(findPair(pair(), [moved], solve)).toBeUndefined();
    const nearby = { ...moved, motion: { east: 20, north: -210, error: 0.04 } };
    expect(findPair(pair(), [nearby], solve)).toEqual({ first: nearby });
  });

  it("finds a pair whose listed brightness is wrong when its stars share a distance and motion", () => {
    // LSPM J1401+5346E is listed at 16.5, but Gaia has it at 13.5.
    const together = {
      motion: { east: 20, north: -30, error: 0.03 },
      details: { gaia: "1", parallax: 17.5, parallaxError: 0.02 },
    };
    const one = { ...star(13.5), ...together };
    const two = { ...star(14.3, {}, [10, 0]), ...together };
    const listed = pair({ mag1: 16.5, mag2: 14.3 });
    expect(findPair(listed, [one, two], solve)).toEqual({
      first: one,
      second: two,
    });
    const passing = { ...two, motion: { east: 90, north: 0, error: 0.03 } };
    expect(findPair(listed, [one, passing], solve)).toBeUndefined();
  });

  it("finds nothing when no star is where the catalog has the first", () => {
    expect(findPair(pair(), [star(6.4, {}, [60, 0])], solve)).toBeUndefined();
  });
});

describe("what's saved about a pair", () => {
  it("saves each star as the other's companion, by name and where it is", () => {
    const first = star(6.4, { simbad: "18 Aur" });
    const second = star(12, { simbad: "TYC 2394-2036-1" }, [10, 0]);
    recordCompanions([pair({ Notes: "V" })], [first, second], solve);
    expect(first.details.companions).toEqual([
      { at: { ra: 80.00335, dec: 34 } },
    ]);
    expect(second.details.companions).toEqual([
      { name: "18 Aur", at: { ra: 80, dec: 34 } },
    ]);
  });

  it("saves only that there's a companion when Gaia saw the two as one star", () => {
    const first = star(6.4);
    recordCompanions([pair({ Notes: "V", sep2: 0.6 })], [first], solve);
    expect(first.details.companions).toEqual([{}]);
  });
});

describe("whether two stars belong together", () => {
  const measured = (parallax: number, parallaxError: number, ruwe = 1) => {
    const distance = 3262 / parallax;
    return {
      ...star(8, { parallax, parallaxError, ruwe }),
      distance,
      nearest: distance,
      farthest: distance,
    };
  };
  const moving = (from: FetchedStar, east: number, north: number) => ({
    ...from,
    motion: { east, north, error: 0.03 },
  });

  it("takes the catalog's word for a pair Gaia can't check", () => {
    expect(isRelated(pair({ Notes: "NV" }), star(8))).toBe(true);
    expect(isRelated(pair({ Notes: "N" }), star(8))).toBe(false);
    expect(isRelated(pair(), star(8))).toBe(false);
  });

  it("doesn't take it for stars Gaia measured poorly whose likely distances don't overlap", () => {
    const at = (nearest: number, farthest: number) => ({
      ...measured(1, 0.4),
      nearest,
      farthest,
    });
    const noted = pair({ Notes: "NV" });
    expect(isRelated(noted, at(1700, 2600), at(2400, 5500))).toBe(true);
    expect(isRelated(noted, at(1700, 2600), at(4100, 5500))).toBe(false);
  });

  it("leaves out HD 35619's neighbor, which the catalog says is unrelated", () => {
    expect(
      isRelated(
        pair({ Notes: "Y", sep2: 2.8 }),
        measured(0.272, 0.042),
        measured(0.047, 0.064),
      ),
    ).toBe(false);
  });

  it("leaves out a pair with notes for and against", () => {
    expect(isRelated(pair({ Notes: "NV Y" }), star(8))).toBe(false);
  });

  it("puts 18 Aurigae and 18 Aurigae B together by their distances alone", () => {
    expect(
      isRelated(
        pair({ Notes: "N", sep2: 3.8 }),
        measured(13.86, 0.053),
        measured(14.08, 0.029),
      ),
    ).toBe(true);
  });

  it("leaves out stars at the same distance but too far apart to be held together", () => {
    const [one, two] = [measured(2, 0.03), measured(2.02, 0.03)];
    expect(isRelated(pair({ sep2: 10 }), one, two)).toBe(true);
    expect(isRelated(pair({ sep2: 60 }), one, two)).toBe(false);
  });

  it("leaves out stars whose panels would give distances that disagree", () => {
    const [one, two] = [measured(1.283, 0.03), measured(1.089, 0.05)];
    expect(isRelated(pair({ sep2: 3 }), one, two)).toBe(false);
    expect(
      isRelated(pair({ Notes: "V" }), measured(5, 0.03), measured(2, 0.03)),
    ).toBe(false);
  });

  it("leaves out HD 46150's neighbor, which is in the same cluster but moves too fast to be held", () => {
    const [one, two] = [measured(0.643, 0.034), measured(0.608, 0.029)];
    const neighbors = pair({ Notes: "N", sep2: 3.5 });
    expect(isRelated(neighbors, moving(one, 0, 0), moving(two, 0.1, 0))).toBe(
      true,
    );
    expect(isRelated(neighbors, moving(one, 0, 0), moving(two, 0.8, 0))).toBe(
      false,
    );
  });

  it("leaves out a fast pair even when the catalog says it belongs together", () => {
    const [one, two] = [measured(17.59, 0.02), measured(17.42, 0.023)];
    const noted = pair({ Notes: "T", sep2: 52 });
    expect(isRelated(noted, moving(one, 0, 0), moving(two, 98, 0))).toBe(false);
  });

  it("allows more speed when a close companion may be what moves one of them, but not any speed", () => {
    const [one, two] = [measured(6.231, 0.087, 3.67), measured(6.348, 0.024)];
    const wide = { sep2: 58.8 };
    const [slow, fast] = [moving(one, 0, 0), moving(two, 2.8, 0)];
    expect(isRelated(pair({ ...wide, Notes: "NV" }), slow, fast)).toBe(true);
    expect(isRelated(pair(wide), slow, fast)).toBe(false);
    const tooFast = moving(two, 35, 0);
    expect(isRelated(pair({ ...wide, Notes: "NV" }), slow, tooFast)).toBe(
      false,
    );
  });
});
