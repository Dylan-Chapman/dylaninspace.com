import { describe, expect, it } from "vitest";
import { distancesQuery, middleDistance } from "./distances.ts";

describe("asking SIMBAD for an object's distances", () => {
  it("looks the object up by its main name", () => {
    expect(distancesQuery("NGC  5474")).toContain(
      "WHERE b.main_id = 'NGC  5474'",
    );
  });
});

describe("the distance the page uses", () => {
  it("is the middle one of an odd number, in light-years", () => {
    expect(
      middleDistance([
        { dist: 7, unit: "Mpc" },
        { dist: 6, unit: "Mpc" },
        { dist: 30, unit: "Mpc" },
      ]),
    ).toEqual({ lightYears: 22_830_948, measurements: 3 });
  });

  it("is halfway between the middle two of an even number", () => {
    expect(
      middleDistance([
        { dist: 6, unit: "Mpc" },
        { dist: 8, unit: "Mpc" },
      ]),
    ).toEqual({ lightYears: 22_830_948, measurements: 2 });
  });

  it("reads distances in kiloparsecs and parsecs too, and units padded with spaces", () => {
    expect(
      middleDistance([
        { dist: 7000, unit: "kpc" },
        { dist: 7_000_000, unit: "pc " },
      ]),
    ).toEqual({ lightYears: 22_830_948, measurements: 2 });
  });

  it("leaves out a distance with no value or an unknown unit", () => {
    expect(
      middleDistance([
        { dist: null, unit: "Mpc" },
        { dist: 7, unit: "ly" },
        { dist: 7, unit: "Mpc" },
      ]),
    ).toEqual({ lightYears: 22_830_948, measurements: 1 });
  });

  it("has none when SIMBAD lists none", () => {
    expect(middleDistance([])).toBeUndefined();
  });
});
