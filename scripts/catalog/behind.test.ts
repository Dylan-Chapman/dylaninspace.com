import { describe, expect, it } from "vitest";
import type { PlateSolve } from "../../src/utils/stars.ts";
import { behindQuery, galaxiesBehind, type BehindRow } from "./behind.ts";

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

const galaxy = (
  main_id: string,
  rvz_redshift: number,
  dec = 54,
  id = main_id,
): BehindRow => ({
  main_id,
  id,
  ra: 210,
  dec,
  galdim_majaxis: 0.5,
  galdim_minaxis: 0.3,
  galdim_angle: 40,
  rvz_redshift,
});

// The Pinwheel, about 22 million light-years away.
const pinwheel = { listed: ["M 101"], distance: 22_000_000 };

describe("asking SIMBAD for galaxies behind", () => {
  it("asks for galaxies with a size and a redshift, with each of their names", () => {
    const query = behindQuery(northUp, 2000, 1500);
    expect(query).toContain("b.otype = 'G..'");
    expect(query).toContain("b.galdim_majaxis >= 0.25");
    expect(query).toContain("b.rvz_redshift >= 0.003");
    expect(query).toContain("JOIN ident AS i ON i.oidref = b.oid");
  });
});

describe("the galaxies behind the photographed object", () => {
  it("says how long each one's light has traveled", () => {
    const [found] = galaxiesBehind(
      [galaxy("LEDA 2468609", 0.08)],
      northUp,
      2000,
      1500,
      pinwheel,
    );
    expect(found.lightTravelYears / 1e9).toBeCloseTo(1.08, 1);
  });

  it("calls a galaxy by its PGC number, which SIMBAD writes as LEDA", () => {
    const rows = [
      galaxy("2MASX J14042419+5456061", 0.068, 54, "2MASX J14042419+5456061"),
      galaxy("2MASX J14042419+5456061", 0.068, 54, "LEDA  214207"),
    ];
    const [found] = galaxiesBehind(rows, northUp, 2000, 1500, pinwheel);
    expect(found.name).toBe("PGC 214207");
  });

  it("calls a galaxy in the NGC by its NGC name before its PGC number", () => {
    const rows = [
      galaxy("NGC  5484", 0.0068, 54, "LEDA   50338"),
      galaxy("NGC  5484", 0.0068, 54, "NGC  5484"),
    ];
    const [found] = galaxiesBehind(rows, northUp, 2000, 1500, pinwheel);
    expect(found.name).toBe("NGC 5484");
  });

  it("calls a galaxy with no PGC number by its main name in SIMBAD", () => {
    const main = "SDSS J140158.85+545518.0";
    const rows = [galaxy(main, 0.15, 54, "WISEA J140158.84+545518.1")];
    const [found] = galaxiesBehind(rows, northUp, 2000, 1500, pinwheel);
    expect(found.name).toBe(main);
  });

  it("leaves out galaxies not much farther than the photographed object", () => {
    // A redshift of 0.003 is about 43 million light-years, less than twice
    // the Pinwheel's distance.
    const rows = [galaxy("NGC  5474", 0.003)];
    expect(galaxiesBehind(rows, northUp, 2000, 1500, pinwheel)).toEqual([]);
  });

  it("leaves out galaxies the entry already lists", () => {
    const rows = [galaxy("NGC  5485", 0.0063)];
    const listed = { ...pinwheel, listed: ["M 101", "NGC  5485"] };
    expect(galaxiesBehind(rows, northUp, 2000, 1500, listed)).toEqual([]);
  });

  it("leaves out galaxies in the circle but past the photograph's edges", () => {
    const rows = [galaxy("LEDA 1", 0.05, 55.1)];
    expect(galaxiesBehind(rows, northUp, 2000, 1500, pinwheel)).toEqual([]);
  });

  it("lists the nearest first", () => {
    const rows = [galaxy("LEDA 2", 0.1), galaxy("LEDA 1", 0.01)];
    expect(
      galaxiesBehind(rows, northUp, 2000, 1500, pinwheel).map(
        ({ name }) => name,
      ),
    ).toEqual(["PGC 1", "PGC 2"]);
  });
});
