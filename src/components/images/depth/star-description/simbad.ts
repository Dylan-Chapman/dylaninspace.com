/** What SIMBAD lists a star as, and its name if astronomers know it. */
import type { StarDetails } from "@/utils/stars";
import { parallaxMeasured } from "./distance";

/**
 * The kinds of object SIMBAD lists stars as, under SIMBAD's codes, in plain
 * words. A code ending in "?" is a kind SIMBAD isn't sure of. A plain star,
 * which SIMBAD lists as "*", and any kind not here, has no kind in the panel.
 */
const KINDS: Record<string, string> = {
  "Y*O": "a young star",
  "Y*?": "possibly a young star",
  "TT*": "a young star like the Sun once was",
  "TT?": "possibly a young star like the Sun once was",
  "Or*": "a young star whose brightness varies",
  "Ae*": "a young hot star",
  "Ae?": "possibly a young hot star",
  "Em*": "a star with glowing gas around it",
  "Be*": "a hot star throwing off gas",
  "Be?": "possibly a hot star throwing off gas",
  "Ma*": "a massive star",
  "s*b": "a blue supergiant",
  "s*y": "a yellow supergiant",
  "s*r": "a red supergiant",
  "**": "a double or multiple star",
  "SB*": "a pair too close to see apart",
  "El*": "a close pair",
  "EB*": "an eclipsing pair",
  "EB?": "possibly an eclipsing pair",
  "RS*": "a star with large spots",
  "BY*": "a star with large spots",
  "Ro*": "a star with large spots",
  "RG*": "a red giant",
  "HB*": "an aging giant",
  "Ev*": "an aging star",
  "AB*": "an aging red giant",
  "AB?": "possibly an aging red giant",
  "LP*": "a cool giant that swells and shrinks",
  "LP?": "possibly a cool giant that swells and shrinks",
  "Mi*": "a cool giant that swells and shrinks",
  "C*": "a carbon star",
  "C*?": "possibly a carbon star",
  "WD*": "a white dwarf",
  "WD?": "possibly a white dwarf",
  "HS*": "a hot subdwarf",
  "BD*": "a brown dwarf",
  "LM*": "a small, cool star",
  "PM*": "a star moving quickly across the sky",
  "V*": "a variable star",
  "Pu*": "a pulsing star",
  "Er*": "a star that flares",
  "Ir*": "a star whose brightness varies unevenly",
  "dS*": "a gently pulsing star",
  "bC*": "a β Cephei star",
  "bC?": "possibly a β Cephei star",
  "Ce*": "a Cepheid",
  "Ce?": "possibly a Cepheid",
  "RR*": "an RR Lyrae star",
  "RR?": "possibly an RR Lyrae star",
  "Pe*": "a star with unusual elements at its surface",
  "Sy?": "possibly a white dwarf with a giant partner",
  X: "a source of X-rays",
  Rad: "a source of radio waves",
  NIR: "a source of infrared light",
  G: "a galaxy",
  "G?": "possibly a galaxy",
  EmG: "a galaxy",
  SBG: "a galaxy",
  rG: "a galaxy",
  QSO: "a galaxy’s bright center",
  "Q?": "possibly a galaxy’s bright center",
  AGN: "a galaxy’s bright center",
  "AG?": "possibly a galaxy’s bright center",
  Sy1: "a galaxy’s bright center",
  Sy2: "a galaxy’s bright center",
  SyG: "a galaxy’s bright center",
  LIN: "a galaxy’s bright center",
  Bla: "a galaxy’s bright center",
  BLL: "a galaxy’s bright center",
  "BL?": "possibly a galaxy’s bright center",
  "Bz?": "possibly a galaxy’s bright center",
};
// The kinds above that lie far beyond the Milky Way.
const BEYOND = new Set(
  "G G? EmG SBG rG QSO Q? AGN AG? Sy1 Sy2 SyG LIN Bla BLL BL? Bz?".split(" "),
);

const UNSPOKEN_NAMES = [
  // A position on the sky ending the name, as in 2MASS J06342465+0449296,
  // IRAS 06314+0533 or ATO J098.5823+05.2595. A Tycho number such as
  // TYC 4835-1123-1 doesn't end like one.
  /\d{4}(\.\d+)?[+-]\d{2}\.?\d{2}[\d.]*$/,
  // Seven digits or more in a row, as in Gaia DR3 3131777319158582272.
  /\d{7}/,
  // A survey number padded with zeros, as in GSC 00154-00628, or with six
  // digits after a dash, as in UCAC4 473-120351.
  /\b0\d{4}|-\d{6}/,
  // A paper's own list, named in square brackets, as in [BNM2013] 66.04 394.
  /^\[/,
];

/**
 * A star's SIMBAD name, for the panel's heading, unless it's a name no one
 * would say aloud: one built from the star's position, a long survey number,
 * or a number from one paper's own list.
 */
export function nameOf(details?: StarDetails) {
  const name = details?.simbad;
  return name && !UNSPOKEN_NAMES.some((shape) => shape.test(name))
    ? name
    : undefined;
}

/** The kind of object SIMBAD lists a star as, such as "A young star". */
export function listedKind(details?: StarDetails) {
  // A galaxy's kind is left out when Gaia measured a distance that puts it
  // inside the Milky Way, so the label doesn't contradict that distance.
  const kind =
    details?.kind && (!BEYOND.has(details.kind) || isBeyond(details))
      ? KINDS[details.kind]
      : undefined;
  return kind && kind[0].toUpperCase() + kind.slice(1);
}

/** Why the distance doesn't apply, when SIMBAD lists the object as one far beyond the Milky Way. */
export function whyNotAStarInSimbad(details?: StarDetails) {
  if (!details?.kind || !isBeyond(details)) return undefined;
  const name = KINDS[details.kind].replace(/^possibly /, "");
  return details.kind.endsWith("?")
    ? `SIMBAD lists this as possibly not a star but ${name} far beyond the Milky Way, in which case the distance shown for it doesn’t apply.`
    : `SIMBAD lists this not as a star but as ${name} far beyond the Milky Way, so the distance shown for it doesn’t apply.`;
}

// SIMBAD sometimes lists a star as a galaxy from a single survey, so its word
// is taken only when Gaia couldn't measure a parallax either, as it couldn't
// for something that far away.
const isBeyond = (details: StarDetails) =>
  details.kind !== undefined &&
  BEYOND.has(details.kind) &&
  !parallaxMeasured(details);
