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
    saw: "It dims regularly, as if two stars were passing in front of each other.",
  },
  EP: {
    name: "a star with a planet passing in front of it",
    saw: "It dims slightly at regular intervals, as if a planet were passing in front of it.",
  },
  ELL: {
    name: "a close pair",
    saw: "Its smooth changes in brightness suggest two stars pulling each other out of shape.",
  },
  RS: {
    name: "a star with large spots",
    saw: "It dims as though large dark spots were rotating into view.",
  },
  SOLAR_LIKE: {
    name: "the Sun",
    saw: "Its brightness varies slightly, much like the Sun’s as sunspots rotate into view.",
  },
  "DSCT|GDOR|SXPHE": {
    name: "a gently pulsing star",
    saw: "It varies like a gently pulsing star, typically over hours or days.",
  },
  BCEP: {
    name: "a β Cephei star",
    saw: "It varies like a β Cephei star, which typically pulses every few hours.",
  },
  SPB: {
    name: "a slowly pulsing hot star",
    saw: "It varies like a slowly pulsing hot star, typically over several days.",
  },
  CEP: {
    name: "a Cepheid",
    saw: "It varies like a Cepheid, a star that swells and shrinks over days or weeks.",
  },
  RR: {
    name: "an RR Lyrae star",
    saw: "It varies like an RR Lyrae star, which usually pulses in less than a day.",
  },
  LPV: {
    name: "a cool giant that swells and shrinks",
    saw: "It varies like a giant star that swells and shrinks over months.",
  },
  YSO: {
    name: "a young star",
    saw: "Its brightness changes irregularly, like a young star drawing in gas.",
  },
  "BE|GCAS|SDOR|WR": {
    name: "a hot star throwing off gas",
    saw: "Its brightness changes irregularly, like a hot star shedding gas.",
  },
  "ACV|CP|MCP|ROAM|ROAP|SXARI": {
    name: "a star with a patchy surface",
    saw: "Small changes in brightness suggest patches of unusual elements rotating into view.",
  },
  CV: {
    name: "a star pulling gas from a partner",
    saw: "It flares up like a star pulling gas from a companion.",
  },
  AGN: {
    name: "a galaxy’s bright center",
    saw: "This may be a galaxy’s bright center far beyond the Milky Way. If so, the distance estimate for a star doesn’t apply.",
  },
};

const SPOTS = {
  gaia: "RS",
  does: "The star dims as dark spots rotate into view.",
};
const PULSING_GIANT = {
  gaia: "LPV",
  does: "It swells and shrinks over months.",
};

/**
 * What a star does when SIMBAD is sure what kind it is, with the kind Gaia
 * gives a star that does the same.
 */
const KNOWN: Record<string, { gaia?: string; does: string }> = {
  "EB*": {
    gaia: "ECL",
    does: "We see the pair dim each time one star passes in front of the other.",
  },
  "El*": {
    gaia: "ELL",
    does: "The two stars pull each other out of shape, so their light changes smoothly as they circle each other.",
  },
  "RS*": SPOTS,
  "BY*": SPOTS,
  "Ro*": SPOTS,
  "a2*": {
    gaia: "ACV|CP|MCP|ROAM|ROAP|SXARI",
    does: "Its brightness changes slightly as patches of unusual elements rotate into view.",
  },
  "Pu*": { does: "Its brightness changes as it swells and shrinks." },
  "dS*": {
    gaia: "DSCT|GDOR|SXPHE",
    does: "It pulses gently, typically over a few hours.",
  },
  "gD*": {
    gaia: "DSCT|GDOR|SXPHE",
    does: "It pulses gently, typically over about a day.",
  },
  "bC*": {
    gaia: "BCEP",
    does: "Stars like this typically pulse every few hours.",
  },
  "Ce*": { gaia: "CEP", does: "It swells and shrinks over days or weeks." },
  "RR*": {
    gaia: "RR",
    does: "Stars like this usually pulse in less than a day.",
  },
  "LP*": PULSING_GIANT,
  "Mi*": PULSING_GIANT,
};

/** Whether Gaia saw a star's brightness change. A galaxy's bright center doesn't count. */
export const changesBrightness = (
  details?: StarDetails,
): details is StarDetails & { variable: string } =>
  !!details?.variable && details.variable !== "AGN";

/**
 * How a star's brightness changes, as a sentence for the summary: what a star
 * of its kind does, unless Gaia saw it vary like a different kind.
 */
export function howBrightnessChanges(details?: StarDetails) {
  const variable = changesBrightness(details) ? details.variable : undefined;
  const saw = variable && VARIABLES[variable]?.saw;
  const known = details?.kind ? KNOWN[details.kind] : undefined;
  if (known && (!saw || known.gaia === variable)) return known.does;
  return saw ?? (variable && "Gaia saw its brightness change over time.");
}

/** What the star varies like, for the details, or Gaia's own name for a kind not listed above. */
export const variesLike = (variable: string) =>
  VARIABLES[variable]?.name ?? variable;

/** Why the distance doesn't apply, when Gaia classifies the object as a galaxy's bright center. */
export const whyNotAStarInGaia = (details?: StarDetails) =>
  details?.variable === "AGN" ? VARIABLES.AGN.saw : undefined;
