/** The queries for the Gaia archive and SIMBAD, which name only the patch of sky. */
import type { SkyPatch } from "./sky-patch.ts";

/** A row of the Gaia query's answer. */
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

// Joining Bailer-Jones et al.'s distances leaves out stars without a parallax,
// almost all fainter than magnitude 20. The archive finds stars in a circle
// quickly but searches the whole sky for a polygon, so the circle picks them
// out and the polygon trims the corners.
export function gaiaQuery(patch: SkyPatch): string {
  return `
SELECT g.source_id, g.ra, g.dec, g.phot_g_mean_mag, g.bp_rp,
  g.parallax, g.parallax_error, g.ruwe,
  g.teff_gspphot, g.teff_gspphot_lower, g.teff_gspphot_upper,
  d.r_med_geo, d.r_lo_geo, d.r_hi_geo,
  d.r_med_photogeo, d.r_lo_photogeo, d.r_hi_photogeo,
  v.best_class_name, a.teff_esphs, a.teff_esphs_uncertainty
FROM gaiadr3.gaia_source AS g
JOIN external.gaiaedr3_distance AS d ON d.source_id = g.source_id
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
