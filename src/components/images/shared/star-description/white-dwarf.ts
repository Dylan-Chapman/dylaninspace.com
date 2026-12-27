/** Catch a star SIMBAD lists as a white dwarf that's too bright to be one. */
import { MEASURED_ROUGHLY, parallaxStrength } from "@/utils/stellar-distance";
import type { ChosenStar } from "./chosen-star";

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
