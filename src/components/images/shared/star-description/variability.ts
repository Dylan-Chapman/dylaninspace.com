/** How Gaia saw a star's brightness change, in plain words. */
import type { StarDetails } from "@/utils/stars";
import { KINDS, knownKind } from "./kinds";

/**
 * The kinds of change in brightness Gaia classifies stars by, under the names
 * Gaia gives them: what the star varies like, for the details, and what Gaia
 * saw, for the summary.
 */
const VARIABLES: Record<string, { name: string; saw?: string }> = {
  ECL: {
    name: KINDS["EB*"].label,
    saw: "It dims regularly, as if two stars were passing in front of each other.",
  },
  EP: {
    name: "a star with a planet passing in front of it",
    saw: "It dims slightly at regular intervals, as if a planet were passing in front of it.",
  },
  ELL: {
    name: KINDS["El*"].label,
    saw: "Its smooth changes in brightness suggest two stars pulling each other out of shape.",
  },
  RS: {
    name: KINDS["RS*"].label,
    saw: "It dims as though large dark spots were rotating into view.",
  },
  SOLAR_LIKE: {
    name: "the Sun",
    saw: "Its brightness varies slightly, much like the Sun’s as sunspots rotate into view.",
  },
  "DSCT|GDOR|SXPHE": {
    name: KINDS["dS*"].label,
    saw: "It varies like a gently pulsing star, typically over hours or days.",
  },
  BCEP: {
    name: KINDS["bC*"].label,
    saw: "It varies like a β Cephei star, which typically pulses every few hours.",
  },
  SPB: {
    name: "a slowly pulsing hot star",
    saw: "It varies like a slowly pulsing hot star, typically over several days.",
  },
  CEP: {
    name: KINDS["Ce*"].label,
    saw: "It varies like a Cepheid, a star that swells and shrinks over days or weeks.",
  },
  RR: {
    name: KINDS["RR*"].label,
    saw: "It varies like an RR Lyrae star, which usually pulses in less than a day.",
  },
  LPV: {
    name: KINDS["LP*"].label,
    saw: "It varies like a giant star that swells and shrinks over months.",
  },
  YSO: {
    name: KINDS["Y*O"].label,
    saw: "Its brightness changes irregularly, like a young star drawing in gas.",
  },
  "BE|GCAS|SDOR|WR": {
    name: KINDS["Be*"].label,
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
  },
};

/**
 * How a star's brightness changes, as a sentence for the summary. When Gaia
 * saw a star of a known kind vary like a different kind, both are said. Gaia
 * gives a star only the kind that fits best, so it could be either or both.
 */
export function howBrightnessChanges({ kind, variable = "" }: StarDetails) {
  const seen = VARIABLES[variable];
  const known = knownKind(kind);
  if (!known?.does)
    return (
      seen?.saw ?? (variable && "Gaia saw its brightness change over time.")
    );
  const does = known.moreExactly?.[variable] ?? known.does;
  const agree = known.moreExactly?.[variable] || known.gaia?.includes(variable);
  return !seen || agree
    ? does
    : `${does} Gaia’s readings look more like those of ${seen.name}.`;
}

/** What the star varies like, for the details, or Gaia's own name for a kind not listed above. */
export const variesLike = (variable: string) =>
  VARIABLES[variable]?.name ?? variable;
