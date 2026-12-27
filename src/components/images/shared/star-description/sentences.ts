/** A sentence of the panel's summary, with the name of the rule that chose it. */
import type { Companion } from "@/utils/stars";

/** A stretch of a sentence, which links to a star when `at` says where one is. */
export interface SentencePart {
  text: string;
  at?: Companion["at"];
}

export interface Sentence {
  /** The rule's name in the development report. A star's distance has none, since every star has one. */
  rule?: string;
  text: string | SentencePart[];
}

/** The sentence a rule gives, or nothing when it has nothing to say. */
export const sentence = (
  rule: string,
  text?: Sentence["text"],
): Sentence | undefined => (text ? { rule, text } : undefined);

export const present = <Item>(items: (Item | undefined)[]) =>
  items.filter((item) => item !== undefined);

/** Sentences joined into one paragraph, with a space between them. */
export const paragraph = (sentences: Sentence[]): SentencePart[] =>
  sentences.flatMap(({ text }, index) => [
    ...(index ? [{ text: " " }] : []),
    ...(typeof text === "string" ? [{ text }] : text),
  ]);

export const textOf = (parts: SentencePart[]) =>
  parts.map(({ text }) => text).join("");
