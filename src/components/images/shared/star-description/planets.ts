/** Say which planets a star has, or why it may have one. */
import { countInWords } from "@/utils/number-words";
import type { StarDetails } from "@/utils/stars";

type Planet = NonNullable<StarDetails["planets"]>[number];

export function planetsSentence({
  planets,
  possiblePlanets,
}: StarDetails): string | undefined {
  if (planets?.length === 1) return knownPlanet(planets[0]);
  if (planets) return `It has ${countInWords(planets.length)} known planets.`;
  if (possiblePlanets?.wobble)
    return `It may have a planet: Gaia saw it wobble slightly, as if something about ${timesAsMassive(Math.round(possiblePlanets.wobble))} as Jupiter were circling it.`;
  if (possiblePlanets?.dips === 1)
    return "It may have a planet: its light dips slightly at regular intervals, as if something were passing in front of it.";
  if (possiblePlanets?.dips)
    return `It may have ${countInWords(possiblePlanets.dips)} planets: its light dips slightly in ${countInWords(possiblePlanets.dips)} regular patterns, as if each came from a planet passing in front of it.`;
}

const ARCHIVE = "https://exoplanetarchive.ipac.caltech.edu/";

/** The NASA Exoplanet Archive's page about a planet, or its front page for a candidate. */
export const planetPage = (name?: string) =>
  name ? `${ARCHIVE}overview/${encodeURIComponent(name)}` : ARCHIVE;

function knownPlanet({ name, period, mass, atLeast }: Planet) {
  const facts = [
    period && `circles it about every ${daysInWords(period)}`,
    mass && `is ${atLeast ? "at least" : "about"} ${massInWords(mass)}`,
  ].filter(Boolean);
  return facts.length
    ? `It has a known planet, ${name}, which ${facts.join(" and ")}.`
    : `It has a known planet, ${name}.`;
}

function daysInWords(period: number) {
  if (period < 1.5) return "day";
  const days = period < 10 ? Number(period.toFixed(1)) : Math.round(period);
  return `${countInWords(days)} days`;
}

const EARTHS_PER_JUPITER = 317.8;

const massInWords = (earths: number) =>
  earths < EARTHS_PER_JUPITER
    ? `${timesAsMassive(Number(earths.toPrecision(2)))} as Earth`
    : `${timesAsMassive(Number((earths / EARTHS_PER_JUPITER).toPrecision(2)))} as Jupiter`;

const timesAsMassive = (times: number) =>
  times === 1 ? "as massive" : `${countInWords(times)} times as massive`;
