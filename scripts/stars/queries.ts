/** The queries for the Gaia archive and SIMBAD, which name the patch of sky or the stars in it. */
import type { SkyPatch } from "./sky-patch.ts";

/** A star from Gaia: a row of the star query with what the lookups found for it. */
export type GaiaRow = {
  source_id: string;
  ra: number;
  dec: number;
  phot_g_mean_mag: number | null;
  bp_rp: number | null;
  phot_bp_rp_excess_factor: number | null;
  parallax: number | null;
  parallax_error: number | null;
  pm: number | null;
  pmra: number | null;
  pmdec: number | null;
  pmra_error: number | null;
  pmdec_error: number | null;
  visibility_periods_used: number | null;
  ipd_frac_multi_peak: number | null;
  num_selected_g_fov: number | null;
  trimmed_range_mag_g_fov: number | null;
  std_dev_over_rms_err_mag_g_fov: number | null;
  iqr_mag_g_fov: number | null;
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
  classprob_dsc_combmod_quasar: number | null;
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

/** A table that Gaia's stars are looked up in by number, and the columns read from it. */
export interface Lookup {
  table: string;
  columns: readonly (keyof GaiaRow)[];
}

/** Bailer-Jones et al.'s distances, which the archive keeps apart from Gaia's own tables. */
export const DISTANCES = {
  table: "external.gaiaedr3_distance",
  columns: [
    "r_med_geo",
    "r_lo_geo",
    "r_hi_geo",
    "r_med_photogeo",
    "r_lo_photogeo",
    "r_hi_photogeo",
  ],
} as const satisfies Lookup;

/** The kind of variable star Gaia classes a star as, for the stars it found varying. */
export const VARIABILITY = {
  table: "gaiadr3.vari_classifier_result",
  columns: ["best_class_name"],
} as const satisfies Lookup;

/** How likely Gaia finds a source to be a quasar, from its light and its motion, from 0 to 1. */
export const QUASAR_CHANCE = {
  table: "gaiadr3.gaia_source",
  columns: ["classprob_dsc_combmod_quasar"],
} as const satisfies Lookup;

export const LIGHT_CURVE = {
  table: "gaiadr3.vari_summary",
  columns: [
    "num_selected_g_fov",
    "trimmed_range_mag_g_fov",
    "std_dev_over_rms_err_mag_g_fov",
    "iqr_mag_g_fov",
  ],
} as const satisfies Lookup;

/** The temperature from Gaia's fit for hot stars. */
export const HOT_STAR_FIT = {
  table: "gaiadr3.astrophysical_parameters",
  columns: ["teff_esphs", "teff_esphs_uncertainty"],
} as const satisfies Lookup;

/** A row of a lookup's answer. */
export type LookupRow<Of extends Lookup> = Pick<
  GaiaRow,
  "source_id" | Of["columns"][number]
>;

/** A row of the star query's answer. */
export type StarRow = Omit<
  GaiaRow,
  [
    typeof DISTANCES,
    typeof VARIABILITY,
    typeof QUASAR_CHANCE,
    typeof LIGHT_CURVE,
    typeof HOT_STAR_FIT,
  ][number]["columns"][number]
>;

// The archive finds stars in a circle quickly but searches the whole sky for
// a polygon, so the circle picks them out and the polygon trims the corners.
export function starQuery(patch: SkyPatch): string {
  return `
SELECT source_id, ra, dec, phot_g_mean_mag, bp_rp, phot_bp_rp_excess_factor,
  parallax, parallax_error, ruwe,
  pm, pmra, pmdec, pmra_error, pmdec_error, visibility_periods_used, ipd_frac_multi_peak,
  teff_gspphot, teff_gspphot_lower, teff_gspphot_upper
FROM gaiadr3.gaia_source
WHERE 1 = CONTAINS(
  POINT('ICRS', ra, dec),
  CIRCLE('ICRS', ${fixed(patch.centerRa)}, ${fixed(patch.centerDec)}, ${fixed(patch.radius + 0.001)})
) AND 1 = CONTAINS(
  POINT('ICRS', ra, dec),
  POLYGON('ICRS', ${patch.corners.flat().map(fixed).join(", ")})
)`.trim();
}

// Small batches keep archive queries from timing out and let a failed
// fetch resume without repeating the batches that finished.
const STARS_PER_LOOKUP = 1000;

/**
 * Queries that look the given Gaia stars up in a table, each asking about a
 * batch of them. The stars are sorted first, so the same stars make the same
 * batches, and the saved answers are found, whatever order Gaia lists them in.
 */
export function lookupQueries(lookup: Lookup, ids: string[]): string[] {
  const sorted = ids.toSorted((a, b) => (BigInt(a) < BigInt(b) ? -1 : 1));
  const queries: string[] = [];
  for (let i = 0; i < sorted.length; i += STARS_PER_LOOKUP) {
    const batch = sorted.slice(i, i + STARS_PER_LOOKUP);
    queries.push(
      `
SELECT source_id, ${lookup.columns.join(", ")}
FROM ${lookup.table}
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
  distances: LookupRow<typeof DISTANCES>[],
): (StarRow & LookupRow<typeof DISTANCES>)[] {
  const byId = new Map(distances.map((row) => [row.source_id, row]));
  return stars.flatMap((star) => {
    const distance = byId.get(star.source_id);
    return distance ? [{ ...star, ...distance }] : [];
  });
}

/** The stars with what a lookup found for them, and nothing for the stars it didn't find. */
export function withLookedUp<
  Row extends { source_id: string },
  Of extends Lookup,
>(stars: Row[], lookup: Of, found: LookupRow<Of>[]): (Row & LookupRow<Of>)[] {
  const byId = new Map(found.map((row) => [row.source_id, row]));
  const nothing = Object.fromEntries(
    lookup.columns.map((column) => [column, null]),
  ) as LookupRow<Of>;
  return stars.map((star) => ({
    ...star,
    ...(byId.get(star.source_id) ?? nothing),
  }));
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
// star can be called by its IAU name, or, when no one would say its main
// name, by another of its names.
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
