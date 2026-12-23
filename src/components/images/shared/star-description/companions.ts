/** Say which stars belong with a star, from the Washington Double Star Catalog. */
import type { StarDetails } from "@/utils/stars";
import { withGreekLetters } from "./simbad";

// Kinds that already say the star is more than one, without naming the others.
const TOO_CLOSE_TO_SEE_APART = new Set(["SB*", "EB*", "El*"]);
const MORE_THAN_ONE = new Set([...TOO_CLOSE_TO_SEE_APART, "**"]);

export function companionsInWords({ companions, kind = "" }: StarDetails) {
  if (!companions) return undefined;
  const names = companions
    .filter((name) => name !== null)
    .map(withGreekLetters);
  // An unnamed companion may be the one the star's kind already mentions.
  if (!names.length && MORE_THAN_ONE.has(kind)) return undefined;
  const another = TOO_CLOSE_TO_SEE_APART.has(kind);
  if (companions.length === 1) {
    const companion = another ? "another companion star" : "a companion star";
    return `It has ${companion}${names.length ? `, ${names[0]}` : ""}.`;
  }
  const list = new Intl.ListFormat("en-US").format(names);
  const all = names.length === companions.length;
  return `It has ${another ? "other " : ""}companion stars${names.length ? `${all ? ":" : ", including"} ${list}` : ""}.`;
}
