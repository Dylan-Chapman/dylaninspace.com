/** Whether a star's name in SIMBAD is one people would say aloud. */

const UNSPOKEN_NAMES = [
  // Numbers joined by a plus or minus sign: a position on the sky, as in
  // 2MASS J06342465+0449296 or IRAS 06314+0533, or a survey number, as in
  // TYC 141-897-1 or GSC 00154-00628.
  /\d[+-]\d/,
  // Seven digits or more in a row, as in Gaia DR3 3131777319158582272.
  /\d{7}/,
  // Letters between digits in one word, a survey's code, as in
  // GSC2.3 N82Y008069.
  /\d[A-Za-z]+\d/,
  // A paper's own list, named in square brackets, as in [BNM2013] 66.04 394.
  /^\[/,
];

/**
 * Whether a name is one people would say, rather than one built from the
 * star's position, a survey number, or a number from one paper's own list.
 */
export function isSayable(name: string) {
  return !UNSPOKEN_NAMES.some((shape) => shape.test(name));
}
