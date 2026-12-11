/** Writing counts in running text, in words when they're small. */

const WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
];

/** A count in words up to ten, such as "six", and in digits above it, such as "20". */
export const countInWords = (count: number) =>
  WORDS[count] ?? count.toLocaleString("en-US");
