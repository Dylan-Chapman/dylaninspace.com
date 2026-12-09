/** The queries for the Gaia archive and SIMBAD, which name the patch of sky or the stars in it. */
import type { SkyPatch } from "./sky-patch.ts";

/** A star from Gaia with its distance: a row of the star query joined to one of the distance queries. */
export type GaiaRow = {
  source_id: string;
  ra: number;
  dec: number;
  phot_g_mean_mag: number | null;
  bp_rp: number | null;
  parallax: number | null;
  parallax_error: number | null;
  ruwe: number | null;
  teff_gspphot: number | null;
  teff_gspphot_lower: number | null;
  teff_gspphot_upper: number | null;
  r_med_geo: number | null;
  r_lo_geo: number | null;
  r_hi_geo: number | null;
  r_med_photogeo: number | null;
  r_lo_photogeo: number | null;
  r_hi_photogeo: number | null;
  best_class_name: string | null;
  teff_esphs: number | null;
  teff_esphs_uncertainty: number | null;
};

/** A row of the SIMBAD query's answer: a star's Gaia DR3 name and what SIMBAD lists about it. */
export type SimbadRow = {
  id: string;
  main_id: string;
  otype: string | null;
  sp_type: string | null;
  nbref: number | null;
};

// The saved answers are found by a hash of the query's text, so changing the
// text, even its spacing or the digits it rounds to, asks the archives again.
const fixed = (n: number) => n.toFixed(6);

const DISTANCE_COLUMNS = [
  "r_med_geo",
  "r_lo_geo",
  "r_hi_geo",
  "r_med_photogeo",
  "r_lo_photogeo",
  "r_hi_photogeo",
] as const;

/** A row of the star query's answer. */
export type StarRow = Omit<GaiaRow, (typeof DISTANCE_COLUMNS)[number]>;
/** A row of a distance query's answer. */
export type DistanceRow = Pick<
  GaiaRow,
  "source_id" | (typeof DISTANCE_COLUMNS)[number]
>;

// The archive finds stars in a circle quickly but searches the whole sky for
// a polygon, so the circle picks them out and the polygon trims the corners.
export function starQuery(patch: SkyPatch): string {
  return `
SELECT g.source_id, g.ra, g.dec, g.phot_g_mean_mag, g.bp_rp,
  g.parallax, g.parallax_error, g.ruwe,
  g.teff_gspphot, g.teff_gspphot_lower, g.teff_gspphot_upper,
  v.best_class_name, a.teff_esphs, a.teff_esphs_uncertainty
FROM gaiadr3.gaia_source AS g
LEFT JOIN gaiadr3.vari_classifier_result AS v ON v.source_id = g.source_id
LEFT JOIN gaiadr3.astrophysical_parameters AS a ON a.source_id = g.source_id
WHERE 1 = CONTAINS(
  POINT('ICRS', g.ra, g.dec),
  CIRCLE('ICRS', ${fixed(patch.centerRa)}, ${fixed(patch.centerDec)}, ${fixed(patch.radius + 0.001)})
) AND 1 = CONTAINS(
  POINT('ICRS', g.ra, g.dec),
  POLYGON('ICRS', ${patch.corners.flat().map(fixed).join(", ")})
)`.trim();
}

// Joining Gaia's own tables to Bailer-Jones et al.'s distances, which the
// archive keeps apart, takes it most of a minute whatever the patch's size,
// long enough that it gives up some days. Looking the distances up by star
// takes a second or two for this many, and each batch's answer is saved, so
// a failed run picks up where it stopped.
const STARS_PER_DISTANCE_QUERY = 1000;

/**
 * Queries for the distances of the given Gaia stars, each asking about a
 * batch of them. The stars are sorted first, so the same stars make the same
 * batches, and the saved answers are found, whatever order Gaia lists them in.
 */
export function distanceQueries(ids: string[]): string[] {
  const sorted = ids.toSorted((a, b) => (BigInt(a) < BigInt(b) ? -1 : 1));
  const queries: string[] = [];
  for (let i = 0; i < sorted.length; i += STARS_PER_DISTANCE_QUERY) {
    const batch = sorted.slice(i, i + STARS_PER_DISTANCE_QUERY);
    queries.push(
      `
SELECT source_id, ${DISTANCE_COLUMNS.join(", ")}
FROM external.gaiaedr3_distance
WHERE source_id IN (${batch.join(", ")})`.trim(),
    );
  }
  return queries;
}

/**
 * The stars with their distances. Stars without one are left out: they have
 * no parallax, and almost all are fainter than magnitude 20.
 */
export function withDistances(
  stars: StarRow[],
  distances: DistanceRow[],
): GaiaRow[] {
  const byId = new Map(distances.map((row) => [row.source_id, row]));
  return stars.flatMap((star) => {
    const distance = byId.get(star.source_id);
    return distance ? [{ ...star, ...distance }] : [];
  });
}

// SIMBAD's positions can differ slightly from Gaia's, so its circle is a
// little wider, and its stars are matched to Gaia's by their Gaia DR3 names.
export function simbadQuery(patch: SkyPatch): string {
  return `
SELECT i.id, b.main_id, b.otype, b.sp_type, b.nbref
FROM ident AS i
JOIN basic AS b ON b.oid = i.oidref
WHERE i.id LIKE 'Gaia DR3 %' AND 1 = CONTAINS(
  POINT('ICRS', b.ra, b.dec),
  CIRCLE('ICRS', ${fixed(patch.centerRa)}, ${fixed(patch.centerDec)}, ${fixed(patch.radius + 0.01)})
)`.trim();
}

/** A row of the alias query's answer: one of the other names SIMBAD lists for a star with a Gaia DR3 name. */
export type AliasRow = {
  gaia_id: string;
  id: string;
};

// Every other name SIMBAD lists for the same stars as the query above, so a
// star whose main name no one would say can be called by one of those.
export function aliasQuery(patch: SkyPatch): string {
  return `
SELECT g.id AS gaia_id, i.id
FROM ident AS g
JOIN basic AS b ON b.oid = g.oidref
JOIN ident AS i ON i.oidref = g.oidref
WHERE g.id LIKE 'Gaia DR3 %' AND i.id NOT LIKE 'Gaia %' AND 1 = CONTAINS(
  POINT('ICRS', b.ra, b.dec),
  CIRCLE('ICRS', ${fixed(patch.centerRa)}, ${fixed(patch.centerDec)}, ${fixed(patch.radius + 0.01)})
)`.trim();
}
