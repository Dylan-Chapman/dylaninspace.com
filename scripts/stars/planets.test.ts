import { describe, expect, it } from "vitest";
import { skyToPixel } from "../../src/utils/stars.ts";
import type { FetchedStar } from "./build-stars.ts";
import { recordPlanets, type PlanetRow } from "./planets.ts";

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

const star = (gaia: string, magnitude: number, north = 0): FetchedStar => {
  const [x, y] = skyToPixel(solve, 80, 34 + north / 3600);
  return {
    x,
    y,
    magnitude,
    color: null,
    distance: 100,
    nearest: 99,
    farthest: 101,
    details: { gaia },
  };
};

const hd46375b: PlanetRow = {
  pl_name: "HD 46375 b",
  gaia_dr3_id: "Gaia DR3 1",
  pl_orbper: 3.023573,
  pl_bmasse: 71.8,
  pl_bmasselim: 0,
  pl_bmassprov: "Msini",
};
const dip = { ra: 80, dec: 34, st_tmag: 11.7 };

describe("finding the stars with planets", () => {
  it("gives a confirmed planet to the star with its Gaia number, and says when its mass is the least it can be", () => {
    const [host, other] = [star("1", 7.7), star("2", 7.7)];
    recordPlanets([hd46375b], [], [], [host, other], solve);
    expect(host.details.planets).toEqual([
      { name: "HD 46375 b", period: 3.02, mass: 71.8, atLeast: true },
    ]);
    expect(other.details.planets).toBeUndefined();
  });

  it("gives a mass only when it was measured, and not when it's the most it can be", () => {
    const massOf = (values: Partial<PlanetRow>) => {
      const host = star("1", 7.7);
      recordPlanets([{ ...hd46375b, ...values }], [], [], [host], solve);
      const { mass, atLeast } = host.details.planets![0];
      return { mass, atLeast };
    };
    expect(massOf({ pl_bmassprov: "Mass" })).toEqual({ mass: 71.8 });
    expect(massOf({ pl_bmassprov: "Mass", pl_bmasselim: -1 })).toEqual({
      mass: 71.8,
      atLeast: true,
    });
    expect(massOf({ pl_bmassprov: "Mass", pl_bmasselim: 1 })).toEqual({});
    expect(massOf({ pl_bmasselim: 1 })).toEqual({});
    expect(massOf({ pl_bmassprov: "M-R relationship" })).toEqual({});
  });

  it("keeps a star's name when no one would say the one its planet uses", () => {
    const host = star("1", 8.5);
    Object.assign(host.details, {
      simbad: "TYC 8998-760-1",
      alias: "HD 1",
    });
    const planet = { ...hd46375b, pl_name: "TYC 8998-760-1 b" };
    recordPlanets([planet], [], [], [host], solve);
    expect(host.details.alias).toBe("HD 1");
  });

  it("calls a star by the name its planet uses, unless the IAU has named it", () => {
    const named = (details: Partial<FetchedStar["details"]>) => {
      const host = star("1", 8.5);
      Object.assign(host.details, details);
      const kelt7b = { ...hd46375b, pl_name: "KELT-7 b" };
      recordPlanets([kelt7b], [], [], [host], solve);
      return host.details.alias;
    };
    expect(named({ simbad: "HD 33643" })).toBe("KELT-7");
    expect(named({ simbad: "KELT-7" })).toBeUndefined();
    expect(named({ simbad: "ksi Per", alias: "Menkib" })).toBe("Menkib");
  });

  it("gives dips in brightness to the star there that's as bright as TESS found it", () => {
    const [faint, host] = [star("1", 17), star("2", 12.2, 1)];
    recordPlanets([], [dip, dip], [], [faint, host], solve);
    expect(host.details.possiblePlanets).toEqual({ dips: 2 });
    expect(faint.details.possiblePlanets).toBeUndefined();
  });

  it("gives dips to no star when none is there", () => {
    const away = star("1", 12.2, 10);
    recordPlanets([], [dip], [], [away], solve);
    expect(away.details.possiblePlanets).toBeUndefined();
  });

  it("gives the mass of what a star wobbles around in Jupiters", () => {
    const host = star("1", 9.5);
    recordPlanets([], [], [{ dr3_source_id: "1", m2: 0.00579 }], [host], solve);
    expect(host.details.possiblePlanets).toEqual({ wobble: 6.1 });
  });

  it("leaves out signs of a possible planet when the star has a known one", () => {
    const host = star("1", 12);
    const wobble = { dr3_source_id: "1", m2: 0.005 };
    recordPlanets([hd46375b], [dip], [wobble], [host], solve);
    expect(host.details.possiblePlanets).toBeUndefined();
  });
});
