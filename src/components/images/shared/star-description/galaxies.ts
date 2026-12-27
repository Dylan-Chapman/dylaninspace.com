/** Say when an object among the stars is a galaxy, or may be one, so a star's distance doesn't apply. */
import type { StarDetails } from "@/utils/stars";
import { galaxyClassification } from "@/utils/stellar-distance";

const GALAXY = "a galaxy";
const BRIGHT_CENTER = "a galaxy’s bright center";

/** What to call the object when SIMBAD lists it as a galaxy, unless Gaia's parallax shows it's a star. */
export function galaxyLabel(details: StarDetails) {
  const galaxy = galaxyClassification(details);
  if (!galaxy || galaxy.status === "conflicting") return undefined;
  const label = galaxy.nucleus ? BRIGHT_CENTER : GALAXY;
  return galaxy.status === "possible" ? `possibly ${label}` : label;
}

/** Why a star's distance doesn't apply, going by Gaia first and then SIMBAD. */
export function whyNotAStar(details?: StarDetails) {
  if (!details) return undefined;
  if (details.variable === "AGN") return maybe(BRIGHT_CENTER);
  const galaxy = details.kind ? galaxyClassification(details) : undefined;
  if (!galaxy || galaxy.status === "conflicting") return undefined;
  if (galaxy.status === "possible")
    return maybe(galaxy.nucleus ? BRIGHT_CENTER : GALAXY);
  return "This galaxy lies far beyond the Milky Way. The distance estimate assumes it’s a star, so it doesn’t apply.";
}

const maybe = (what: string) =>
  `This may be ${what} far beyond the Milky Way. If so, the distance estimate for a star doesn’t apply.`;
