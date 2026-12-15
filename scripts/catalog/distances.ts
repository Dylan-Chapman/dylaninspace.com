/** The query for the distances SIMBAD lists for an object, and the one the page uses from them. */
import { adqlText } from "../shared/archive.ts";
import { LIGHT_YEARS_PER_PARSEC } from "../shared/units.ts";

/** A row of the query's answer: one measured distance, in the unit it was published in. */
export type DistanceRow = { dist: number | null; unit: string | null };

/** The distances SIMBAD lists for an object, by its main name in SIMBAD. */
export const distancesQuery = (mainName: string) =>
  `
SELECT d.dist, d.unit
FROM mesDistance AS d
JOIN basic AS b ON b.oid = d.oidref
WHERE b.main_id = ${adqlText(mainName)}`.trim();

const PARSECS = { pc: 1, kpc: 1e3, Mpc: 1e6 } as Record<string, number>;

/**
 * The middle of the distances SIMBAD lists, in light-years, and how many
 * there are. The middle one is used rather than their average, since one
 * paper's estimate can be far off the others'.
 */
export function middleDistance(rows: DistanceRow[]) {
  const lightYears = rows
    .flatMap(({ dist, unit }) => {
      const parsecs = unit && PARSECS[unit.trim()];
      return dist && dist > 0 && parsecs
        ? [dist * parsecs * LIGHT_YEARS_PER_PARSEC]
        : [];
    })
    .sort((a, b) => a - b);
  if (!lightYears.length) return undefined;
  const half = lightYears.length >> 1;
  const middle =
    lightYears.length % 2
      ? lightYears[half]
      : (lightYears[half - 1] + lightYears[half]) / 2;
  return { lightYears: Math.round(middle), measurements: lightYears.length };
}
