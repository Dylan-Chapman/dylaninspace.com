// Made-up stars and helpers that the star description's tests share.
import type { StarDetails } from "@/utils/stars";
import type { ChosenStar } from "./chosen-star";
import { measurementsOf } from "./measurements";
import { paragraph, textOf, type Sentence } from "./sentences";
import { describeStar } from "./summary";
import { gaiaTemperature } from "./temperature";

const rosette = { distance: 5200, name: "the Rosette Nebula", galaxy: false };

// A star about 1,520 light-years away, well in front of the Rosette, whose
// distance Gaia measured well.
export const inFront = { likely: 1520, nearest: 1480, farthest: 1565 };
export const wellMeasured = { parallax: 2.14, parallaxError: 0.031 };

export function star(
  details?: Omit<StarDetails, "gaia">,
  distance: Pick<ChosenStar, "likely" | "nearest" | "farthest"> = inFront,
): ChosenStar {
  return {
    ...distance,
    magnitude: 11.43,
    details: details && { gaia: "3131777319158582272", ...details },
  };
}

// The panel keeps "light-years" on one line with an invisible word joiner,
// which is left out here so the sentences read as they're typed.
const plain = (text?: string) => text?.replaceAll("\u2060", "");
const inWords = (sentences: Sentence[]) =>
  textOf(paragraph(sentences)) || undefined;
export const said = (chosen: ChosenStar) => {
  const { kind, where, nature, companions, planets, behavior, certainty } =
    describeStar(chosen, rosette);
  return {
    kind,
    where: plain(inWords(where))!,
    nature: inWords(nature),
    companions: companions && inWords([companions]),
    planets: planets && inWords([planets]),
    behavior: inWords(behavior),
    certainty: plain(certainty),
  };
};

// The tests of the rules check which kind of sentence the panel chose, and
// the numbers in it, rather than its exact words. Each kind of sentence is
// told apart by a phrase only it has, so rewording a sentence means changing
// only its phrase here. The exact words are checked once, in "the panel's
// wording".
function kindOf<Kind extends string>(
  sentence: string | undefined,
  phrases: [Kind, RegExp][],
): Kind | undefined {
  if (sentence === undefined) return undefined;
  const found = phrases.find(([, phrase]) => phrase.test(sentence));
  if (!found) throw new Error(`No kind of sentence matches “${sentence}”`);
  return found[0];
}

/** Which observation the test is checking in the summary. */
export const extraSentence = (chosen: ChosenStar) => {
  const { nature, behavior } = said(chosen);
  if (behavior) return "brightness changes";
  return kindOf(nature, [
    ["hot by its spectral type", /spectrum/],
    ["may be hot", /may be a hot star/],
    ["hot", /as hot as the Sun’s surface/],
    ["solar", /about as hot as the Sun/],
  ]);
};

/** Where the summary puts the star, next to the photographed object. */
export const placed = (chosen: ChosenStar) =>
  kindOf(said(chosen).where, [
    ["distance doesn't apply", /far beyond the Milky Way/],
    ["as far as the object", /as far away as/],
    ["in front", /in front of/],
    ["behind", /behind/],
  ]);

/** How well the details say the star's distance is known. */
export const distanceKnown = (chosen: ChosenStar) =>
  kindOf(said(chosen).certainty, [
    ["poor fit", /single star/],
    ["precisely", /within about/],
    ["only just", /only just/],
    ["roughly", /roughly/],
    ["estimated", /estimate/],
    ["well", /well/],
    ["range only", /uncertainty/],
  ]);

export const temperatureIn = (chosen: ChosenStar) =>
  measurementsOf(chosen).temperature;
export const temperatureOf = (details: Omit<StarDetails, "gaia">) =>
  gaiaTemperature({ gaia: "1", ...details });
