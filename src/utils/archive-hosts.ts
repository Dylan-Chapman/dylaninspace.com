/** Where SIMBAD and VizieR are served, for fetching from them and for links on the page. */

// The CDS in Strasbourg runs both, and Harvard and IDIA in South Africa keep
// copies at the same paths. The scripts try them in this order, and pages link
// to the first, so reordering a list moves both. The CDS's own servers come
// last because they've been down for weeks at a time since late 2026.
export const SIMBAD_HOSTS = [
  "https://simbad.cfa.harvard.edu",
  "https://simbad.idia.ac.za",
  "https://simbad.cds.unistra.fr",
];

export const VIZIER_HOSTS = [
  "https://vizier.cfa.harvard.edu",
  "https://vizier.idia.ac.za",
  "https://vizier.cds.unistra.fr",
];

/** The address of SIMBAD's page for an object, by any name SIMBAD knows it by. */
export const simbadPageHref = (name: string) =>
  `${SIMBAD_HOSTS[0]}/simbad/sim-id?Ident=${encodeURIComponent(name)}`;

/** The address of SIMBAD's list of everything within `arcseconds` of a point on the sky, given in degrees. */
export const simbadAroundHref = (ra: number, dec: number, arcseconds: number) =>
  `${SIMBAD_HOSTS[0]}/simbad/sim-coo?Coord=${encodeURIComponent(
    `${ra.toFixed(5)} ${dec >= 0 ? "+" : ""}${dec.toFixed(5)}`,
  )}&Radius=${arcseconds}&Radius.unit=arcsec`;

/**
 * The address of VizieR's page for rows of a catalog, with the query written
 * as VizieR's address takes it, such as `-source=VII/20/catalog&Sh2=275`.
 */
export const vizierPageHref = (query: string) =>
  `${VIZIER_HOSTS[0]}/viz-bin/VizieR-5?${query}`;
