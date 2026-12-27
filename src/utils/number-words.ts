/** Writing numbers in running text, in words when they're small counts. */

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
  WORDS[count] ?? withCommas(count);

/** A number in digits, with commas between the thousands, such as "1,520". */
export const withCommas = (number: number) => number.toLocaleString("en-US");
