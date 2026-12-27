/** Say which stars belong with a star, with a link to each one the reader can go to. */
import type { Companion, StarDetails } from "@/utils/stars";
import { countInWords } from "@/utils/number-words";
import { withGreekLetters } from "./simbad";

/** A stretch of a sentence, which links to a star when `at` says where one is. */
export interface SentencePart {
  text: string;
  at?: Companion["at"];
}

// Kinds that already say the star is more than one, without naming the others.
const TOO_CLOSE_TO_SEE_APART = new Set(["SB*", "EB*", "El*"]);
const MORE_THAN_ONE = new Set([...TOO_CLOSE_TO_SEE_APART, "**"]);

export function companionsSentence(
  { companions, kind = "" }: StarDetails,
  { redDwarf = false } = {},
): SentencePart[] | undefined {
  if (!companions) return undefined;
  // A companion that isn't shown may be the one the star's kind already
  // mentions.
  if (MORE_THAN_ONE.has(kind) && !companions.some(({ at }) => at))
    return undefined;
  const another = TOO_CLOSE_TO_SEE_APART.has(kind);
  if (companions.length === 1) {
    const [{ name, at, redDwarf: smallCompanion }] = companions;
    const what = smallCompanion
      ? `, ${redDwarf ? "another" : "a"} red dwarf.`
      : ".";
    const companion = another ? "another companion star" : "a companion star";
    return name
      ? [
          { text: `It has ${companion}, ` },
          { text: withGreekLetters(name), at },
          { text: what },
        ]
      : [{ text: "It has " }, { text: companion, at }, { text: what }];
  }
  const listed = companions
    .toSorted((a, b) => Number(!a.name) - Number(!b.name))
    .map(({ name, at, redDwarf: small }) => ({
      text: name
        ? (small ? "the red dwarf " : "") + withGreekLetters(name)
        : at
          ? (small ? "a red dwarf" : "one") + " without a common name"
          : "one not shown here",
      at,
    }));
  const count = countInWords(companions.length);
  return [
    { text: `It has ${count} ${another ? "other " : ""}companion stars: ` },
    ...inList(listed),
    { text: "." },
  ];
}

/** The parts with the commas and the "and" of a written list between them. */
const inList = (parts: SentencePart[]): SentencePart[] =>
  new Intl.ListFormat("en-US")
    .formatToParts(parts.map((_, index) => String(index)))
    .map(({ type, value }) =>
      type === "element" ? parts[Number(value)] : { text: value },
    );

export const textOf = (parts: SentencePart[]) =>
  parts.map(({ text }) => text).join("");
