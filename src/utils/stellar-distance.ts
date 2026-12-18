/** How well Gaia measured a parallax and whether a stellar distance applies. */
import type { StarDetails } from "./stars";

export const MEASURED_WELL = 10;
export const fitsPoorly = ({ ruwe = 0 }: StarDetails) => ruwe > 1.4;
export const MEASURED_ROUGHLY = 3;

export const parallaxStrength = ({ parallax, parallaxError }: StarDetails) =>
  parallax !== undefined && parallaxError ? parallax / parallaxError : 0;

// SIMBAD's galaxy types, grouped by what the reader sees.
// https://simbad.cds.unistra.fr/Pages/guide/otypes_desc.htx
const GALAXIES = new Set(
  "G G? LSB bCG SBG H2G EmG rG GiP GiG GiC BiC".split(" "),
);
const NUCLEI = new Set(
  "AGN AG? SyG Sy1 Sy2 LIN QSO Q? Bla Bz? BLL BL?".split(" "),
);

interface GalaxyClassification {
  status: "confirmed" | "possible" | "conflicting";
  nucleus: boolean;
}

export function galaxyClassification(
  details: StarDetails,
): GalaxyClassification | undefined {
  const { kind } = details;
  if (!kind) return undefined;
  const nucleus = NUCLEI.has(kind);
  if (!nucleus && !GALAXIES.has(kind)) return undefined;

  // A single survey can mistake a star for a galaxy. A measurable parallax
  // puts it close enough to cast doubt on that identification.
  if (parallaxStrength(details) >= MEASURED_ROUGHLY)
    return { status: "conflicting", nucleus };
  return { status: kind.endsWith("?") ? "possible" : "confirmed", nucleus };
}
