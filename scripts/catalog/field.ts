/** Finding the objects in a photograph that its entry could list, to suggest them. */
import { readableName } from "../../src/utils/other-objects.ts";
import {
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

/**
 * The query for objects with a name from one of `CATALOGS` and a size of at
 * least `SMALLEST`, in a circle around the photograph that takes in its corners.
 */
export function fieldQuery(solve: PlateSolve, width: number, height: number) {
  const [ra, dec] = pixelToSky(solve, width / 2, height / 2);
  const degreesPerPixel = Math.sqrt(
    Math.abs(solve.CD1_1 * solve.CD2_2 - solve.CD1_2 * solve.CD2_1),
  );
  const radius = (Math.hypot(width, height) / 2) * degreesPerPixel * 1.05;
  const named = CATALOGS.map((catalog) => `i.id LIKE '${catalog}%'`).join(
    " OR ",
  );
  return `
SELECT b.main_id, b.ra, b.dec, b.galdim_majaxis, i.id
FROM basic AS b
JOIN ident AS i ON i.oidref = b.oid
WHERE CONTAINS(POINT('ICRS', b.ra, b.dec), CIRCLE('ICRS', ${ra.toFixed(5)}, ${dec.toFixed(5)}, ${radius.toFixed(4)})) = 1
  AND b.galdim_majaxis >= ${SMALLEST}
  AND (${named})`.trim();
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
  const rank = (id: string) =>
    CATALOGS.findIndex((catalog) => id.startsWith(catalog));
  const best = new Map<string, FieldRow>();
  for (const row of rows) {
    const known = best.get(row.main_id);
    if (!known || rank(row.id) < rank(known.id)) best.set(row.main_id, row);
  }
  return [...best.values()]
    .filter(({ main_id }) => !listed.includes(main_id))
    .map((row) => {
      const [x, y] = skyToPixel(solve, row.ra, row.dec);
      return { name: readableName(row.id), size: row.galdim_majaxis, x, y };
    })
    .filter(({ x, y }) => x >= 0 && x <= width && y >= 0 && y <= height)
    .sort((a, b) => b.size - a.size);
}
