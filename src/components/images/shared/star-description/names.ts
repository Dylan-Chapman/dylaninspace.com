/** What to call a star, if it has a name people can say. */
import { isSayable } from "@/utils/star-names";
import type { StarDetails } from "@/utils/stars";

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
// Some stars Bayer named after the Greek letters ran out share a Latin letter.
const LATIN_BAYER = /^([A-Za-z])(\d\d) /;

/**
 * A name from SIMBAD with its Bayer letter written in Greek, as in "ξ Per"
 * for "ksi Per" and "ξ¹ Cet" for "ksi01 Cet". A Latin letter's number is
 * raised too, as in "f¹ Ori" for "f01 Ori".
 */
export function withGreekLetters(name: string) {
  return name
    .replace(
      BAYER,
      (_, letter: string, number?: string) =>
        `${GREEK_LETTERS[letter]}${number ? superscript(Number(number)) : ""} `,
    )
    .replace(
      LATIN_BAYER,
      (_, letter: string, number: string) =>
        `${letter}${superscript(Number(number))} `,
    );
}

const superscript = (number: number) =>
  [...String(number)].map((digit) => SUPERSCRIPTS[Number(digit)]).join("");
