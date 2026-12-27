/** Finding the objects in a photograph that its entry could list, to suggest them. */
import { readableName } from "../../src/utils/object-size.ts";
import {
  degreesPerPixel,
  pixelToSky,
  skyToPixel,
  type PlateSolve,
} from "../../src/utils/stars.ts";

/** A row of the field query's answer: an object, where it is and how large, and one of its names. */
export type FieldRow = {
  main_id: string;
  ra: number;
  dec: number;
  galdim_majaxis: number;
  id: string;
};

// The catalogs whose names people know, best first. SIMBAD writes the
// Messier catalog's names with spaces to line up their numbers, as "M  51".
const CATALOGS = ["M ", "NGC ", "IC ", "UGC ", "SH  2-"];
// Objects smaller than this on the sky, in arcminutes, are left out, since
// most photographs show them as hardly more than a star.
const SMALLEST = 1;

/** A circle around the photograph that takes in its corners, its radius in degrees. */
function aroundPhotograph(solve: PlateSolve, width: number, height: number) {
  const [ra, dec] = pixelToSky(solve, width / 2, height / 2);
  const radius =
    (Math.hypot(width, height) / 2) * degreesPerPixel(solve) * 1.05;
  return { ra, dec, radius };
}

/** The same circle, as the part of a VizieR query that asks for only what's in it. */
export function vizierCircle(solve: PlateSolve, width: number, height: number) {
  const { ra, dec, radius } = aroundPhotograph(solve, width, height);
  return `-c=${ra.toFixed(5)}${dec < 0 ? "-" : "%2B"}${Math.abs(dec).toFixed(5)}&-c.rd=${radius.toFixed(4)}`;
}

type OnTheSky = { ra: number; dec: number };

/** How far apart two nearby points on the sky are, given in degrees. */
export const arcsecondsApart = (a: OnTheSky, b: OnTheSky) =>
  Math.hypot((a.ra - b.ra) * Math.cos((a.dec * Math.PI) / 180), a.dec - b.dec) *
  3600;

/** The ADQL condition for objects in a circle around the photograph that takes in its corners. */
export function inPhotograph(solve: PlateSolve, width: number, height: number) {
  const { ra, dec, radius } = aroundPhotograph(solve, width, height);
  return `CONTAINS(POINT('ICRS', b.ra, b.dec), CIRCLE('ICRS', ${ra.toFixed(5)}, ${dec.toFixed(5)}, ${radius.toFixed(4)})) = 1`;
}

/**
 * The query for objects with a name from one of `CATALOGS` and a size of at
 * least `SMALLEST`, in the photograph.
 */
export function fieldQuery(solve: PlateSolve, width: number, height: number) {
  const named = CATALOGS.map((catalog) => `i.id LIKE '${catalog}%'`).join(
    " OR ",
  );
  return `
SELECT b.main_id, b.ra, b.dec, b.galdim_majaxis, i.id
FROM basic AS b
JOIN ident AS i ON i.oidref = b.oid
WHERE ${inPhotograph(solve, width, height)}
  AND b.galdim_majaxis >= ${SMALLEST}
  AND (${named})`.trim();
}

/** Whether a point `x`, `y` in pixels is on a photograph `width` by `height` pixels. */
export const isOnPhotograph = (
  { x, y }: { x: number; y: number },
  width: number,
  height: number,
) => x >= 0 && x <= width && y >= 0 && y <= height;

/**
 * One row for each object in `rows`, which hold one of its names each: the
 * row with its name in the best of `catalogs`, or with its main name when it
 * has none of them.
 */
export function bestNamed<Row extends { main_id: string; id: string }>(
  rows: Row[],
  catalogs: string[],
) {
  const rank = (id: string) => {
    const index = catalogs.findIndex((catalog) => id.startsWith(catalog));
    return index < 0 ? catalogs.length : index;
  };
  const best = new Map<string, Row>();
  for (const row of rows) {
    const known = best.get(row.main_id);
    if (!known || rank(row.id) < rank(known.id)) best.set(row.main_id, row);
  }
  return [...best.values()].map((row) =>
    rank(row.id) < catalogs.length ? row : { ...row, id: row.main_id },
  );
}

/**
 * The objects inside the photograph that the entry doesn't list yet, by
 * SIMBAD's main names in `listed`, largest first, each called by its name
 * in the best of `CATALOGS`, with where it is on the photograph in pixels.
 */
export function suggestions(
  rows: FieldRow[],
  solve: PlateSolve,
  width: number,
  height: number,
  listed: string[],
) {
  return bestNamed(rows, CATALOGS)
    .filter(({ main_id }) => !listed.includes(main_id))
    .map((row) => {
      const [x, y] = skyToPixel(solve, row.ra, row.dec);
      return { name: readableName(row.id), size: row.galdim_majaxis, x, y };
    })
    .filter((object) => isOnPhotograph(object, width, height))
    .sort((a, b) => b.size - a.size);
}
