/** Finding the quasars behind the photographed object, which a photograph shows as points of light, like stars. */
import type { QuasarBehind } from "../../src/utils/galaxies-behind.ts";
import { readableName } from "../../src/utils/object-size.ts";
import { MEASURED_ROUGHLY } from "../../src/utils/stellar-distance.ts";
import { skyToPixel, type PlateSolve } from "../../src/utils/stars.ts";
import { isFarBehind, type BehindRow, type InFront } from "./behind.ts";
import {
  arcsecondsApart,
  bestNamed,
  isOnPhotograph,
  vizierCircle,
} from "./field.ts";
import { lightTravelYears } from "./redshift.ts";

/** A row of the Million Quasars catalog: where an object is, and what kind it is. */
export type MilliquasRow = {
  RAJ2000: number;
  DEJ2000: number;
  /** Letters for its kind, then for how it was seen, such as QX for a quasar also seen in X-rays. */
  Type: string;
};

/** A row of Gaia's answer: how bright a quasar is, and its parallax. */
export type QuasarLightRow = {
  source_id: string;
  phot_g_mean_mag: number | null;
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
  return [
    "-source=VII/294/catalog",
    vizierCircle(solve, width, height),
    "-out=RAJ2000,DEJ2000,Type",
    "-out.max=unlimited",
  ].join("&");
}

const gaiaNumber = ({ id }: BehindRow) =>
  id.startsWith(GAIA_NAME) ? id.slice(GAIA_NAME.length) : undefined;

/** The rows of SIMBAD's answer for the galaxies the Million Quasars catalog calls quasars. */
export function quasarRows(rows: BehindRow[], milliquas: MilliquasRow[]) {
  const quasars = milliquas.filter(({ Type }) => Type.startsWith("Q"));
  return rows.filter((row) =>
    quasars.some(
      ({ RAJ2000: ra, DEJ2000: dec }) =>
        arcsecondsApart(row, { ra, dec }) <= MATCH_ARCSECONDS,
    ),
  );
}

/** The query for how bright the quasars in `rows` are, by the Gaia numbers SIMBAD lists, or nothing when it lists none. */
export function quasarLightQuery(rows: BehindRow[]) {
  const numbers = rows.flatMap((row) => gaiaNumber(row) ?? []).sort();
  if (!numbers.length) return undefined;
  return `
SELECT source_id, phot_g_mean_mag, parallax, parallax_error
FROM gaiadr3.gaia_source
WHERE source_id IN (${numbers.join(", ")})`.trim();
}

/** A quasar behind the photographed object, with where it is on the photograph in pixels and its Gaia G magnitude. */
export type FoundQuasar = QuasarBehind & {
  x: number;
  y: number;
  magnitude: number;
};

/**
 * The quasars on the photograph that Gaia measured and that are far behind the
 * photographed object, nearest first. One with a parallax Gaia could measure
 * is left out, since it's probably a star.
 */
export function quasarsBehind(
  rows: BehindRow[],
  light: QuasarLightRow[],
  solve: PlateSolve,
  width: number,
  height: number,
  inFront: InFront,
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
          quasar: true,
          x,
          y,
          magnitude: measured.phot_g_mean_mag,
        },
      ];
    })
    .filter(
      (quasar) =>
        isOnPhotograph(quasar, width, height) && isFarBehind(quasar, inFront),
    )
    .sort((a, b) => a.redshift - b.redshift);
}
