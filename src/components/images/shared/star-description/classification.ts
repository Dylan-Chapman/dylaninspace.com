/** Explain what a confirmed classification means for the star we see, and catch one its brightness rules out. */
import { MEASURED_ROUGHLY, parallaxStrength } from "@/utils/stellar-distance";
import type { ChosenStar } from "./chosen-star";

const explanations: Record<string, string> = {
  "WD*":
    "A white dwarf is a star’s leftover core, usually about the size of Earth.",
  "RG*":
    "The Sun will swell into a red giant like this in about five billion years.",
  "EB*": "We see the pair dim each time one star passes in front of the other.",
  "Y*O":
    "Stars this young may still be gathering gas from the cloud where they formed.",
  "TT*":
    "The Sun went through a stage like this while the planets were beginning to form.",
  "Ro*": "The star dims as dark spots rotate into view.",
  "Pu*": "Its brightness changes as it swells and shrinks.",
  "SB*": "Shifts in the stars’ spectra reveal their orbit around each other.",
  "No*":
    "A white dwarf pulled gas from its companion until the gas exploded, and for a while the pair shone thousands of times brighter.",
  "Ce*":
    "The longer a Cepheid takes to brighten and fade, the more light it generally gives off.",
};

// The brightest a white dwarf would look from 10 parsecs away, in magnitudes.
// In the sample photographs, the ones SIMBAD lists are all fainter than 9 or
// brighter than 6, which are ordinary stars.
const BRIGHTEST_WHITE_DWARF = 8;
const TEN_PARSECS = 32.6156; // in light-years

/**
 * Whether SIMBAD lists the star as a white dwarf though it gives off far too
 * much light to be one, even at the nearest it's likely to be.
 */
export function tooBrightForWhiteDwarf({
  magnitude,
  nearest,
  details,
}: ChosenStar) {
  if (!details?.kind?.startsWith("WD")) return false;
  if (parallaxStrength(details) < MEASURED_ROUGHLY) return false;
  const fromTenParsecs = magnitude - 5 * Math.log10(nearest / TEN_PARSECS);
  return fromTenParsecs < BRIGHTEST_WHITE_DWARF;
}

export function explainKind(
  kind?: string,
  { hasObservation = false, varies = false } = {},
) {
  if (!kind) return;
  if (hasObservation && (kind === "Y*O" || kind === "TT*")) return;
  if (varies && ["EB*", "Ro*", "Pu*"].includes(kind)) return;
  return explanations[kind];
}
