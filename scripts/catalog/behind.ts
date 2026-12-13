/** Finding the galaxies far behind the photographed object, which its photograph may show too. */
import type { GalaxyBehind } from "../../src/utils/galaxies-behind.ts";
import { readableName } from "../../src/utils/other-objects.ts";
import { skyToPixel, type PlateSolve } from "../../src/utils/stars.ts";
import { bestNamed, inPhotograph, isOnPhotograph } from "./field.ts";
import { lightTravelYears } from "./redshift.ts";

/** A row of the query's answer: a galaxy, where it is, how large and turned, its redshift, and one of its names. */
export type BehindRow = {
  main_id: string;
  id: string;
  ra: number;
  dec: number;
  galdim_majaxis: number;
  galdim_minaxis: number | null;
  galdim_angle: number | null;
  rvz_redshift: number;
};

// The catalogs to name a galaxy from, best first. HyperLEDA carries on the
// PGC's numbers past the original catalog, and SIMBAD writes them all as
// LEDA, so those are called PGC.
const CATALOGS = ["M ", "NGC ", "IC ", "UGC ", "LEDA "];
const nameOf = (id: string) => readableName(id).replace(/^LEDA /, "PGC ");

// Galaxies smaller than this on the sky, in arcminutes, are left out, since
// they'd be only a few pixels across even in a detailed photograph.
const SMALLEST = 0.25;
// Below this redshift, a galaxy's own motion is about as large as the
// universe's expansion, so its redshift says little about its distance.
const LEAST_REDSHIFT = 0.003;

/** The query for galaxies in the photograph with a size and a redshift, with a row for each of their names. */
export const behindQuery = (solve: PlateSolve, width: number, height: number) =>
  `
SELECT b.main_id, b.ra, b.dec, b.galdim_majaxis, b.galdim_minaxis, b.galdim_angle, b.rvz_redshift, i.id
FROM basic AS b
JOIN ident AS i ON i.oidref = b.oid
WHERE ${inPhotograph(solve, width, height)}
  AND b.otype = 'G..'
  AND b.galdim_majaxis >= ${SMALLEST}
  AND b.rvz_redshift >= ${LEAST_REDSHIFT}`.trim();

/** A galaxy behind the photographed object, with where it is on the photograph in pixels. */
export type FoundBehind = GalaxyBehind & { x: number; y: number };

/**
 * The galaxies on the photograph that are at least twice as far away as the
 * photographed object, `distance` light-years away, leaving out those the
 * entry lists by their main names in `listed`, nearest first. Each is called
 * by its name in the best of `CATALOGS`.
 */
export function galaxiesBehind(
  rows: BehindRow[],
  solve: PlateSolve,
  width: number,
  height: number,
  { listed, distance }: { listed: string[]; distance: number },
): FoundBehind[] {
  return bestNamed(rows, CATALOGS)
    .filter(({ main_id }) => !listed.includes(main_id))
    .map((row) => {
      const [x, y] = skyToPixel(solve, row.ra, row.dec);
      return {
        simbad: row.main_id,
        name: nameOf(row.id),
        ra: row.ra,
        dec: row.dec,
        major: row.galdim_majaxis,
        ...(row.galdim_minaxis !== null && { minor: row.galdim_minaxis }),
        ...(row.galdim_angle !== null && { angle: row.galdim_angle }),
        redshift: row.rvz_redshift,
        lightTravelYears: lightTravelYears(row.rvz_redshift),
        x,
        y,
      };
    })
    .filter(
      (galaxy) =>
        isOnPhotograph(galaxy, width, height) &&
        galaxy.lightTravelYears >= 2 * distance,
    )
    .sort((a, b) => a.redshift - b.redshift);
}
