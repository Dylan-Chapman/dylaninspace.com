import { describe, expect, it } from "vitest";
import type { PlateSolve } from "../../src/utils/stars.ts";
import type { BehindRow } from "./behind.ts";
import {
  quasarLightQuery,
  quasarRows,
  quasarsBehind,
  type QuasarLightRow,
} from "./quasars.ts";

// North up and east to the left, a thousandth of a degree to a pixel, with
// the reference point in the middle of a photograph 2000 by 1500 pixels.
const northUp: PlateSolve = {
  CRPIX1: 1000,
  CRPIX2: 750,
  CRVAL1: 210,
  CRVAL2: 54,
  CD1_1: -0.001,
  CD1_2: 0,
  CD2_1: 0,
  CD2_2: -0.001,
};

const named = (id: string, dec = 54): BehindRow => ({
  main_id: "[VV96] J140000.0+540000",
  id,
  ra: 210,
  dec,
  galdim_majaxis: null,
  galdim_minaxis: null,
  galdim_angle: null,
  rvz_redshift: 1.42,
});
const rows = [
  named("[VV96] J140000.0+540000"),
  named("SDSS J140000.00+540000.0"),
  named("Gaia DR3 1511855775639650304"),
];
const light: QuasarLightRow = {
  source_id: "1511855775639650304",
  phot_g_mean_mag: 17.5,
  parallax: 0.05,
  parallax_error: 0.1,
};
const pinwheel = { listed: ["M 101"], distance: 21_000_000 };
const found = (measured: QuasarLightRow[], from = rows, inFront = pinwheel) =>
  quasarsBehind(from, measured, northUp, 2000, 1500, inFront);

describe("which of SIMBAD's galaxies are quasars", () => {
  const listed = (Type: string, arcsecondsNorth = 0) => ({
    RAJ2000: 210,
    DEJ2000: 54 + arcsecondsNorth / 3600,
    Type,
  });

  it("is what the Million Quasars catalog says", () => {
    expect(quasarRows(rows, [listed("QX")])).toEqual(rows);
    expect(quasarRows(rows, [listed("AX")])).toEqual([]);
  });

  it("needs the catalog's quasar to be at the same place", () => {
    expect(quasarRows(rows, [listed("Q", 1)])).toEqual(rows);
    expect(quasarRows(rows, [listed("Q", 5)])).toEqual([]);
  });
});

describe("asking Gaia how bright the quasars are", () => {
  it("asks by the Gaia numbers SIMBAD lists", () => {
    expect(quasarLightQuery(rows)).toContain(
      "source_id IN (1511855775639650304)",
    );
  });

  it("asks nothing when SIMBAD lists none", () => {
    expect(quasarLightQuery(rows.slice(0, 2))).toBeUndefined();
  });
});

describe("the quasars behind the photographed object", () => {
  it("have the brightness Gaia measured, and no size", () => {
    const [quasar] = found([light]);
    expect(quasar.magnitude).toBe(17.5);
    expect(quasar).not.toHaveProperty("major");
    expect(quasar.x).toBeCloseTo(1000);
  });

  it("are called by a name without a paper's initials when they have one", () => {
    const [quasar] = found([light]);
    expect(quasar.name).toBe("SDSS J140000.00+540000.0");
    expect(quasar.simbad).toBe("[VV96] J140000.0+540000");
  });

  it("leave out one with a parallax Gaia could measure, which is a star", () => {
    expect(found([{ ...light, parallax: 1.773 }])).toEqual([]);
  });

  it("leave out one the entry lists, such as the photographed object itself", () => {
    const listed = ["[VV96] J140000.0+540000"];
    expect(found([light], rows, { listed, distance: 21_000_000 })).toEqual([]);
  });

  it("leave out one less than twice as far away as the photographed object", () => {
    const distance = 5_000_000_000;
    expect(found([light], rows, { listed: [], distance })).toEqual([]);
  });

  it("leave out one Gaia didn't measure, or past the photograph's edges", () => {
    expect(found([])).toEqual([]);
    const past = rows.map((row) => ({ ...row, dec: 55.1 }));
    expect(found([light], past)).toEqual([]);
  });
});
