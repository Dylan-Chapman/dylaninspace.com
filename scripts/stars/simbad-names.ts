/** A star's names in SIMBAD, cleaned up, and the best of its other names for a star whose main name no one would say. */
import { isSayable } from "../../src/utils/star-names.ts";

/**
 * A star's name in SIMBAD, with single spaces and without the mark SIMBAD
 * puts before some names to say what kind of name it is. "C*", the catalog
 * of carbon stars, isn't one of those marks.
 */
export function simbadName(id: string): string {
  return id.replace(/^(\*|\*\*|V\*|Cl\*|EM\*|NAME) +/, "").replace(/ +/g, " ");
}

// The kinds of name a star is best called by, best first, as SIMBAD writes
// them. Any other name people can say comes after these.
const PREFERRED_NAMES = [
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

const preference = (id: string) => {
  const rank = PREFERRED_NAMES.findIndex((kind) => kind.test(id));
  return rank === -1 ? PREFERRED_NAMES.length : rank;
};

/**
 * The name people can say that a star is best called by, from SIMBAD's
 * other names for it, or nothing if it has none. Among names of the same
 * kind, the shortest is chosen, and then the first in alphabetical order, so
 * fetching again chooses the same one.
 */
export function bestAlias(ids: string[]): string | undefined {
  const [best] = ids
    .map((id) => ({ id, name: simbadName(id) }))
    .filter(({ name }) => isSayable(name))
    .sort(
      (a, b) =>
        preference(a.id) - preference(b.id) ||
        a.name.length - b.name.length ||
        (a.name < b.name ? -1 : 1),
    );
  return best?.name;
}
