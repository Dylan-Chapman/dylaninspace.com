/** How Gaia saw a star's brightness change, in plain words. */
import type { StarDetails } from "@/utils/stars";

/**
 * The kinds of change in brightness Gaia classifies stars by, under the names
 * Gaia gives them: what the star varies like, for the details, and what Gaia
 * saw, for the summary.
 */
const VARIABLES: Record<string, { name: string; saw: string }> = {
  ECL: {
    name: "an eclipsing pair",
    saw: "Gaia saw it dim at regular intervals, as a pair of stars does when one passes in front of the other.",
  },
  ELL: {
    name: "a close pair",
    saw: "Gaia saw its brightness rise and fall smoothly, as a pair of stars does when they’re so close that each pulls the other out of round.",
  },
  RS: {
    name: "a star with large spots",
    saw: "Gaia saw its brightness waver, as a star’s does when large dark spots on it turn in and out of view.",
  },
  SOLAR_LIKE: {
    name: "the Sun",
    saw: "Gaia saw its brightness waver slightly, as the Sun’s does when sunspots turn in and out of view.",
  },
  "DSCT|GDOR|SXPHE": {
    name: "a gently pulsing star",
    saw: "Gaia saw it brighten and dim slightly over hours or days, as a star does when it gently pulses.",
  },
  BCEP: {
    name: "a β Cephei star",
    saw: "Gaia saw it brighten and dim every few hours, as a hot, heavy star does when it pulses.",
  },
  SPB: {
    name: "a slowly pulsing hot star",
    saw: "Gaia saw it brighten and dim over a few days, as a hot star does when it slowly pulses.",
  },
  CEP: {
    name: "a Cepheid",
    saw: "Gaia saw it brighten and dim over days, as a giant star does when it swells and shrinks.",
  },
  RR: {
    name: "an RR Lyrae star",
    saw: "Gaia saw it brighten and dim in less than a day, as an old, pulsing star does.",
  },
  LPV: {
    name: "a cool giant that swells and shrinks",
    saw: "Gaia saw it brighten and dim over months, as a cool giant does when it swells and shrinks.",
  },
  YSO: {
    name: "a young star",
    saw: "Gaia saw its brightness change unevenly, as a young star’s does while it’s still forming and drawing in gas.",
  },
  "BE|GCAS|SDOR|WR": {
    name: "a hot star throwing off gas",
    saw: "Gaia saw its brightness change unevenly, as a hot, heavy star’s does when it throws off gas.",
  },
  "ACV|CP|MCP|ROAM|ROAP|SXARI": {
    name: "a star with a patchy surface",
    saw: "Gaia saw its brightness change slightly as it spins, as a star’s does when its surface has patches of unusual elements.",
  },
  CV: {
    name: "a star pulling gas from a partner",
    saw: "Gaia saw it flare up, as a pair of stars does when one pulls gas from the other.",
  },
  AGN: {
    name: "a galaxy’s bright center",
    saw: "Gaia’s measurements suggest this isn’t a star at all, but the bright center of a galaxy far beyond the Milky Way, so the distance shown for it doesn’t apply.",
  },
};

/** Whether Gaia saw a star's brightness change. A galaxy's bright center doesn't count. */
export const changesBrightness = (
  details?: StarDetails,
): details is StarDetails & { variable: string } =>
  !!details?.variable && details.variable !== "AGN";

/** What Gaia saw the star's brightness do, as a sentence for the summary. */
export const howBrightnessChanged = (variable: string) =>
  VARIABLES[variable]?.saw ?? "Gaia saw its brightness change over time.";

/** What the star varies like, for the details, or Gaia's own name for a kind not listed above. */
export const variesLike = (variable: string) =>
  VARIABLES[variable]?.name ?? variable;

/** Why the distance doesn't apply, when Gaia classifies the object as a galaxy's bright center. */
export const whyNotAStarInGaia = (details?: StarDetails) =>
  details?.variable === "AGN" ? VARIABLES.AGN.saw : undefined;
