/** A star's names in SIMBAD, cleaned up, and which of its other names to call it by. */
import iauStarNames from "../../src/utils/sky/star-names.json" with { type: "json" };
import { isSayable } from "../../src/utils/star-names.ts";

/**
 * A star's name in SIMBAD, with single spaces and without the mark SIMBAD
 * puts before some names to say what kind of name it is. "C*", the catalog
 * of carbon stars, isn't one of those marks.
 */
export function simbadName(id: string): string {
  return id.replace(/^(\*|\*\*|V\*|Cl\*|EM\*|NAME) +/, "").replace(/ +/g, " ");
}

// The kinds of name people use for a star when they write about it, best
// first, as SIMBAD writes them. Other catalogs, such as TASS4 or PPM, list
// millions of stars by number, and no one calls a star by those.
const NAMES_PEOPLE_USE = [
  // A proper name, as in NAME Rosette HH1.
  /^NAME /,
  // A Bayer or Flamsteed name, as in * 12 Mon.
  /^\* /,
  // A variable star's name, as in V* V578 Mon.
  /^V\* /,
  // The Henry Draper catalog, as in HD 46150.
  /^HDE? /,
  // A star's number in a cluster's catalog, as in NGC 2244 131 or
  // Cl* NGC 2244 PS 151.
  /^(Cl\* |(NGC|IC) +\d+ +\d)/,
];

const preference = (id: string) =>
  NAMES_PEOPLE_USE.findIndex((kind) => kind.test(id));

/**
 * The name a star is best called by, from SIMBAD's other names for it, or
 * nothing if none is a name people use. Among names of the same kind, the
 * shortest is chosen, and then the first in alphabetical order, so fetching
 * again chooses the same one.
 */
export function bestAlias(ids: string[]): string | undefined {
  const [best] = ids
    .map((id) => ({ id, name: simbadName(id), rank: preference(id) }))
    .filter(({ name, rank }) => rank !== -1 && isSayable(name))
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        a.name.length - b.name.length ||
        (a.name < b.name ? -1 : 1),
    );
  return best?.name;
}

const IAU_NAMES = new Set(iauStarNames.map((star) => star[3]));

/**
 * The star's name in the IAU's catalog of star names, the list the sky charts
 * name stars from, if SIMBAD lists it among the star's names. SIMBAD's other
 * proper names include other spellings, such as Menkhib for Menkib, and names
 * that aren't a star's, such as Rosette HH1, so only the IAU's are taken.
 */
export function iauName(ids: string[]): string | undefined {
  return ids
    .filter((id) => id.startsWith("NAME "))
    .map(simbadName)
    .find(isIauName);
}

export const isIauName = (name: string) => IAU_NAMES.has(name);
