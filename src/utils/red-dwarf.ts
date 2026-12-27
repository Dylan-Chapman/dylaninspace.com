/** Telling which stars are red dwarfs, from their color and how much light they give off. */
import type { StarDetails } from "./stars.ts";
import { MEASURED_WELL, parallaxStrength } from "./stellar-distance.ts";

const TEN_PARSECS = 32.6156; // in light-years

// The bluest and brightest a red dwarf can be, in Gaia's color and in
// magnitudes from 10 parsecs away. No star in the sample photographs with a
// spectral type hotter than M passes.
const BLUEST = 1.8;
const BRIGHTEST = 7.8;
// Dust makes a star about this many magnitudes dimmer for each magnitude it
// reddens it, so an orange star behind dust isn't taken for a red dwarf.
const DIMMED_BY_DUST = 2;
// Fainter than this, it may be a brown dwarf.
const FAINTEST = 15;
// Red dwarfs are cooler than about 3,900 K, and Gaia's estimates can be a few
// hundred off.
const HOTTEST = 4200;

// SIMBAD's kinds that a red dwarf can be listed as. Others, such as a young
// star still settling, are something else first.
const KINDS = new Set("* ** PM* LM* V* BY* Er* Ro* Em*".split(" "));

export function isRedDwarf({
  magnitude,
  color,
  distance,
  details,
}: {
  magnitude: number;
  color?: number | null;
  distance: number;
  details?: StarDetails;
}) {
  if (!details || color == null || color < BLUEST) return false;
  if (parallaxStrength(details) < MEASURED_WELL) return false;
  if (details.kind && !KINDS.has(details.kind)) return false;
  if (details.temperature && details.temperature > HOTTEST) return false;
  const fromTenParsecs = magnitude - 5 * Math.log10(distance / TEN_PARSECS);
  return (
    fromTenParsecs > BRIGHTEST + DIMMED_BY_DUST * (color - BLUEST) &&
    fromTenParsecs < FAINTEST
  );
}
