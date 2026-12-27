/** Say which stars belong with a star, with a link to each one the reader can go to. */
import type { StarDetails } from "@/utils/stars";
import { countInWords } from "@/utils/number-words";
import { knownKind } from "./kinds";
import { withGreekLetters } from "./names";
import type { SentencePart } from "./sentences";

export function companionsSentence(
  { companions, kind }: StarDetails,
  { redDwarf = false } = {},
): SentencePart[] | undefined {
  if (!companions) return undefined;
  const another = knownKind(kind)?.closePair;
  // A companion that isn't shown may be the one the star's kind already
  // mentions.
  if ((another || kind === "**") && !companions.some(({ at }) => at))
    return undefined;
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
