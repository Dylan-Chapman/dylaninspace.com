/** The queries for an object's size on the sky, and reading the size from their answers. */
import {
  SHARPLESS_BIBCODE,
  type CatalogSize,
} from "../../src/utils/object-size.ts";

/** A row of the SIMBAD query's answer: the object, its size if SIMBAD lists one, and its Sharpless name if it has one. */
export type SimbadSizeRow = {
  main_id: string;
  galdim_majaxis: number | null;
  galdim_minaxis: number | null;
  galdim_bibcode: string | null;
  sharpless: string | null;
};

/** A row of the Sharpless catalog's answer: the cloud's number and its widest extent in arcminutes. */
export type SharplessRow = { Sh2: number; Diam: number | null };

// SIMBAD reads a name compared with `=` as it reads a name typed into its
// search, so "NGC 1499" finds "NGC  1499" and "M101" finds "M 101". It
// writes Sharpless names with two spaces, as "SH  2-275".
export function simbadSizeQuery(name: string): string {
  return `
SELECT b.main_id, b.galdim_majaxis, b.galdim_minaxis, b.galdim_bibcode,
  s.id AS sharpless
FROM ident AS i
JOIN basic AS b ON b.oid = i.oidref
LEFT JOIN ident AS s ON s.oidref = b.oid AND s.id LIKE 'SH  2-%'
WHERE i.id = '${name.replaceAll("'", "''")}'`.trim();
}

/** The number in a Sharpless name as SIMBAD writes it, such as 275 for "SH  2-275". */
export function sharplessNumber(name: string): number | undefined {
  const number = name.match(/^SH\s+2-(\d+)$/)?.[1];
  return number === undefined ? undefined : Number(number);
}

/** The query for a cloud's widest extent in Sharpless's catalog on VizieR. */
export const sharplessQuery = (number: number) =>
  `-source=VII/20/catalog&Sh2=${number}&-out=Sh2,Diam`;

/** The size SIMBAD lists, if it lists one. */
export function simbadSize(row: SimbadSizeRow): CatalogSize | undefined {
  if (row.galdim_majaxis === null || row.galdim_bibcode === null) {
    return undefined;
  }
  const sharpless = row.sharpless && sharplessNumber(row.sharpless);
  return {
    major: row.galdim_majaxis,
    ...(row.galdim_minaxis !== null && { minor: row.galdim_minaxis }),
    catalog: "simbad",
    object: row.main_id,
    bibcode: row.galdim_bibcode,
    ...(sharpless && { sharpless }),
  };
}

/** The size the Sharpless catalog gives, if it gives one. */
export function sharplessSize(row: SharplessRow): CatalogSize | undefined {
  if (row.Diam === null) return undefined;
  return {
    major: row.Diam,
    catalog: "sharpless",
    sharpless: row.Sh2,
    bibcode: SHARPLESS_BIBCODE,
  };
}
