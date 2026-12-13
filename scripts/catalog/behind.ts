/** Finding the galaxies far behind the photographed object, which its photograph may show too. */
import type { GalaxyBehind } from "../../src/utils/galaxies-behind.ts";
import { readableName } from "../../src/utils/other-objects.ts";
import { skyToPixel, type PlateSolve } from "../../src/utils/stars.ts";
import {
  aroundPhotograph,
  bestNamed,
  inPhotograph,
  isOnPhotograph,
} from "./field.ts";
import { lightTravelYears, lightYearsAcross } from "./redshift.ts";

/** A row of the query's answer: a galaxy, where it is, how large and turned, its redshift, and one of its names. */
export type BehindRow = {
  main_id: string;
  id: string;
  ra: number;
  dec: number;
  galdim_majaxis: number | null;
  galdim_minaxis: number | null;
  galdim_angle: number | null;
  rvz_redshift: number;
};

/** A row with its size worked out from what SDSS measured, when SIMBAD lists none. */
export type SizedRow = BehindRow & { sizedFromSdss?: true };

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

/**
 * The query for galaxies in the photograph with a redshift, and a size
 * unless SIMBAD lists none, with a row for each of their names.
 */
export const behindQuery = (solve: PlateSolve, width: number, height: number) =>
  `
SELECT b.main_id, b.ra, b.dec, b.galdim_majaxis, b.galdim_minaxis, b.galdim_angle, b.rvz_redshift, i.id
FROM basic AS b
JOIN ident AS i ON i.oidref = b.oid
WHERE ${inPhotograph(solve, width, height)}
  AND b.otype = 'G..'
  AND (b.galdim_majaxis >= ${SMALLEST} OR b.galdim_majaxis IS NULL)
  AND b.rvz_redshift >= ${LEAST_REDSHIFT}`.trim();

/** A row of SDSS's answer: a galaxy it measured, where it is and its shape in the red band. */
export type SdssRow = {
  RA_ICRS: number;
  DE_ICRS: number;
  /** Its Petrosian radius, in arcseconds. */
  rPrad: number;
  /**
   * How uncertain that is. SDSS gives a radius it couldn't measure an
   * uncertainty of -1000, and a stand-in radius.
   */
  e_rPrad: number | null;
  /** How wide it is for its length. */
  rdVell: number | null;
  /** The angle of its length, east of north, in degrees. */
  rPA: number | null;
};

// For the 37 galaxies behind the Pinwheel that both SIMBAD and SDSS measured,
// SIMBAD's length was a median 2.9 times SDSS's Petrosian radius, and their
// angles and shapes agreed within a few degrees and a tenth.
const LENGTH_PER_PETROSIAN_RADIUS = 2.9;
// SIMBAD puts a galaxy SDSS found where SDSS does, so its match is this close.
const MATCH_ARCSECONDS = 3;
// SDSS sometimes measures a piece of a nearby galaxy, or a faint one with the
// sky around it, as one much larger. A size from SDSS that makes a galaxy
// wider than this is left out; it's about the widest SIMBAD lists behind the
// Pinwheel.
const MOST_LIGHT_YEARS_ACROSS = 250_000;

/** The query for the galaxies SDSS measured in the photograph, large enough to keep. */
export function sdssQuery(solve: PlateSolve, width: number, height: number) {
  const { ra, dec, radius } = aroundPhotograph(solve, width, height);
  const smallestRadius = (SMALLEST * 60) / LENGTH_PER_PETROSIAN_RADIUS;
  return [
    "-source=V/154/sdss16",
    `-c=${ra.toFixed(5)}${dec < 0 ? "-" : "%2B"}${Math.abs(dec).toFixed(5)}`,
    `-c.rd=${radius.toFixed(4)}`,
    "class=3",
    `rPrad=%3E${smallestRadius.toFixed(2)}`,
    "-out=RA_ICRS,DE_ICRS,rPrad,e_rPrad,rdVell,rPA",
    "-out.max=unlimited",
  ].join("&");
}

/**
 * Gives each galaxy SIMBAD lists no size for the size, shape and angle SDSS
 * measured for it. It's left out when SDSS has no galaxy at its place,
 * couldn't measure the one there, or measured it too large for how far away
 * it is.
 */
export function sizedFromSdss(rows: BehindRow[], sdss: SdssRow[]): SizedRow[] {
  const arcsecondsApart = (row: BehindRow, measured: SdssRow) =>
    Math.hypot(
      (row.ra - measured.RA_ICRS) * Math.cos((row.dec * Math.PI) / 180),
      row.dec - measured.DE_ICRS,
    ) * 3600;
  return rows.flatMap((row): SizedRow[] => {
    if (row.galdim_majaxis !== null) return [row];
    const nearest = sdss
      .filter((measured) => arcsecondsApart(row, measured) <= MATCH_ARCSECONDS)
      .sort((a, b) => arcsecondsApart(row, a) - arcsecondsApart(row, b))[0];
    if (!nearest || nearest.e_rPrad === null || nearest.e_rPrad < 0) return [];
    const major = (nearest.rPrad * LENGTH_PER_PETROSIAN_RADIUS) / 60;
    if (lightYearsAcross(major, row.rvz_redshift) > MOST_LIGHT_YEARS_ACROSS)
      return [];
    // SDSS writes a missing angle as a large negative number.
    const angle =
      nearest.rPA !== null && nearest.rPA > -360
        ? ((nearest.rPA % 180) + 180) % 180
        : null;
    return [
      {
        ...row,
        galdim_majaxis: major,
        galdim_minaxis: nearest.rdVell !== null ? major * nearest.rdVell : null,
        galdim_angle: angle,
        sizedFromSdss: true,
      },
    ];
  });
}

/** A galaxy behind the photographed object, with where it is on the photograph in pixels. */
export type FoundBehind = GalaxyBehind & { x: number; y: number };

/**
 * The galaxies on the photograph that are at least twice as far away as the
 * photographed object, `distance` light-years away, and large enough to see,
 * leaving out those the entry lists by their main names in `listed`, nearest
 * first. Each is called
 * by its name in the best of `CATALOGS`.
 */
export function galaxiesBehind(
  rows: SizedRow[],
  solve: PlateSolve,
  width: number,
  height: number,
  { listed, distance }: { listed: string[]; distance: number },
): FoundBehind[] {
  return bestNamed(rows, CATALOGS)
    .filter(
      (row): row is SizedRow & { galdim_majaxis: number } =>
        !listed.includes(row.main_id) &&
        row.galdim_majaxis !== null &&
        row.galdim_majaxis >= SMALLEST,
    )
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
        ...(row.sizedFromSdss && { sizeFrom: "SDSS" as const }),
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
