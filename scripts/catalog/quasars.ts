/** Finding the quasars behind the photographed object, which a photograph shows as points of light, like stars. */
import type { QuasarBehind } from "../../src/utils/galaxies-behind.ts";
import { readableName } from "../../src/utils/object-size.ts";
import { MEASURED_ROUGHLY } from "../../src/utils/stellar-distance.ts";
import {
  degreesPerPixel,
  skyToPixel,
  type PlateSolve,
} from "../../src/utils/stars.ts";
import type { BehindRow } from "./behind.ts";
import { aroundPhotograph, bestNamed, isOnPhotograph } from "./field.ts";
import { lightTravelYears } from "./redshift.ts";

/** A row of the Million Quasars catalog: where an object is, and what kind it is. */
export type MilliquasRow = {
  RAJ2000: number;
  DEJ2000: number;
  /** Letters for its kind, then for how it was seen, such as QX for a quasar also seen in X-rays. */
  Type: string;
};

/** A row of Gaia's answer: how bright a quasar is, its color and its parallax. */
export type QuasarLightRow = {
  source_id: string;
  phot_g_mean_mag: number | null;
  bp_rp: number | null;
  parallax: number | null;
  parallax_error: number | null;
};

// The names to call a quasar by, best first. Many of SIMBAD's main names for
// them start with a paper's initials in brackets, which no one would say.
const CATALOGS = ["QSO ", "SDSS ", "SBSS ", "2MASS ", "LAMOST "];
const GAIA_NAME = "Gaia DR3 ";
const MATCH_ARCSECONDS = 2;

/** The query for the Million Quasars catalog's objects in the photograph. */
export function milliquasQuery(
  solve: PlateSolve,
  width: number,
  height: number,
) {
  const { ra, dec, radius } = aroundPhotograph(solve, width, height);
  return [
    "-source=VII/294/catalog",
    `-c=${ra.toFixed(5)}${dec < 0 ? "-" : "%2B"}${Math.abs(dec).toFixed(5)}`,
    `-c.rd=${radius.toFixed(4)}`,
    "-out=RAJ2000,DEJ2000,Type",
    "-out.max=unlimited",
  ].join("&");
}

// How far from its place to look for a quasar's light, in arcseconds: about
// two pixels of the Pinwheel's photograph, and never fewer pixels than this.
const DOT_ARCSECONDS = 5.6;
const FEWEST_PIXELS = 1.5;

/** How far from its place a quasar's light can be on the photograph, in pixels. */
export const dotRadius = (solve: PlateSolve) =>
  Math.max(FEWEST_PIXELS, DOT_ARCSECONDS / (degreesPerPixel(solve) * 3600));

const gaiaNumber = ({ id }: BehindRow) =>
  id.startsWith(GAIA_NAME) ? id.slice(GAIA_NAME.length) : undefined;

/** The rows of SIMBAD's answer for the galaxies the Million Quasars catalog calls quasars. */
export function quasarRows(rows: BehindRow[], milliquas: MilliquasRow[]) {
  const quasars = milliquas.filter(({ Type }) => Type.startsWith("Q"));
  return rows.filter((row) =>
    quasars.some(
      ({ RAJ2000, DEJ2000 }) =>
        Math.hypot(
          (row.ra - RAJ2000) * Math.cos((row.dec * Math.PI) / 180),
          row.dec - DEJ2000,
        ) *
          3600 <=
        MATCH_ARCSECONDS,
    ),
  );
}

/** The query for how bright the quasars in `rows` are, by the Gaia numbers SIMBAD lists, or nothing when it lists none. */
export function quasarLightQuery(rows: BehindRow[]) {
  const numbers = rows.flatMap((row) => gaiaNumber(row) ?? []).sort();
  if (!numbers.length) return undefined;
  return `
SELECT source_id, phot_g_mean_mag, bp_rp, parallax, parallax_error
FROM gaiadr3.gaia_source
WHERE source_id IN (${numbers.join(", ")})`.trim();
}

/** A quasar behind the photographed object, with where it is on the photograph in pixels. */
export type FoundQuasar = QuasarBehind & { x: number; y: number };

/**
 * The quasars on the photograph that Gaia measured, nearest first. One with a
 * parallax Gaia could measure is left out, since it's probably a star.
 */
export function quasarsBehind(
  rows: BehindRow[],
  light: QuasarLightRow[],
  solve: PlateSolve,
  width: number,
  height: number,
): FoundQuasar[] {
  const lightOf = new Map(light.map((row) => [row.source_id, row]));
  const numberOf = new Map(
    rows.flatMap((row) => {
      const number = gaiaNumber(row);
      return number ? [[row.main_id, number]] : [];
    }),
  );
  return bestNamed(rows, CATALOGS)
    .flatMap((row): FoundQuasar[] => {
      const measured = lightOf.get(numberOf.get(row.main_id) ?? "");
      if (!measured || measured.phot_g_mean_mag === null) return [];
      const { parallax, parallax_error } = measured;
      if (
        parallax !== null &&
        parallax_error !== null &&
        parallax >= MEASURED_ROUGHLY * parallax_error
      )
        return [];
      const [x, y] = skyToPixel(solve, row.ra, row.dec);
      return [
        {
          simbad: row.main_id,
          name: readableName(row.id),
          ra: row.ra,
          dec: row.dec,
          redshift: row.rvz_redshift,
          lightTravelYears: lightTravelYears(row.rvz_redshift),
          quasar: {
            magnitude: measured.phot_g_mean_mag,
            ...(measured.bp_rp !== null && { color: measured.bp_rp }),
          },
          x,
          y,
        },
      ];
    })
    .filter((quasar) => isOnPhotograph(quasar, width, height))
    .sort((a, b) => a.redshift - b.redshift);
}
