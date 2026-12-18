/** What SIMBAD lists a star as, and its name if people can say it. */
import { isSayable } from "@/utils/star-names";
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
  GiG: "a galaxy",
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
  "G GiG G? EmG SBG rG QSO Q? AGN AG? Sy1 Sy2 SyG LIN Bla BLL BL? Bz?".split(
    " ",
  ),
);

/**
 * A star's name for the panel's heading: the name saved to call it by, if
 * there is one, or else its main name in SIMBAD, if people can say it.
 */
export function nameOf(details?: StarDetails) {
  const main = details?.simbad;
  const name = details?.alias ?? (main && isSayable(main) ? main : undefined);
  return name && withGreekLetters(name);
}

/**
 * SIMBAD's abbreviations of the Greek letters in Bayer names, as in
 * "ksi Per".
 */
const GREEK_LETTERS: Record<string, string> = {
  alf: "α",
  bet: "β",
  gam: "γ",
  del: "δ",
  eps: "ε",
  zet: "ζ",
  eta: "η",
  tet: "θ",
  iot: "ι",
  kap: "κ",
  lam: "λ",
  mu: "μ",
  nu: "ν",
  ksi: "ξ",
  omi: "ο",
  pi: "π",
  rho: "ρ",
  sig: "σ",
  tau: "τ",
  ups: "υ",
  phi: "φ",
  chi: "χ",
  psi: "ψ",
  ome: "ω",
};
const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";

// SIMBAD pads the two-letter abbreviations with a dot, as in "pi. Ori", and
// numbers stars that share a letter with two digits, as in "ksi01 Cet".
const BAYER = new RegExp(
  `^(${Object.keys(GREEK_LETTERS).join("|")})\\.?(\\d\\d)? `,
);

/**
 * A name from SIMBAD with its Bayer letter written in Greek, as in "ξ Per"
 * for "ksi Per" and "ξ¹ Cet" for "ksi01 Cet".
 */
export function withGreekLetters(name: string) {
  return name.replace(
    BAYER,
    (_, letter: string, number?: string) =>
      `${GREEK_LETTERS[letter]}${number ? superscript(Number(number)) : ""} `,
  );
}

const superscript = (number: number) =>
  [...String(number)].map((digit) => SUPERSCRIPTS[Number(digit)]).join("");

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
  const kind = KINDS[details.kind].replace(/^possibly /, "");
  if (details.kind.endsWith("?"))
    return `This may be ${kind} far beyond the Milky Way. If so, we can’t estimate its distance as we would for a star.`;
  return "This galaxy lies far beyond the Milky Way. The distance estimate based on Gaia’s measurements assumes we’re looking at a star, so it doesn’t apply here.";
}

// SIMBAD sometimes lists a star as a galaxy from a single survey, so its word
// is taken only when Gaia couldn't measure a parallax either, as it couldn't
// for something that far away.
const isBeyond = (details: StarDetails) =>
  details.kind !== undefined &&
  BEYOND.has(details.kind) &&
  !parallaxMeasured(details);
