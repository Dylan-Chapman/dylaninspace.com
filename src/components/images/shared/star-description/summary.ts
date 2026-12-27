/** Describe a star's location, its properties and what its classification means. */
import { isRedDwarf } from "@/utils/red-dwarf";
import type { StarDetails } from "@/utils/stars";
import { compareWithSun } from "./solar";
import { explainKind, tooBrightForWhiteDwarf } from "./classification";
import { companionsSentence, type SentencePart } from "./companions";
import type { ChosenStar } from "./chosen-star";
import {
  distanceCertainty,
  distanceTag,
  whereIs,
  type Photographed,
} from "./distance";
import { motionSentence } from "./motion";
import { planetsSentence } from "./planets";
import { listedKind, nameOf, whyNotAStarInSimbad } from "./simbad";
import {
  howHotByGaia,
  howHotForType,
  temperatureFromType,
} from "./temperature";
import {
  changesBrightness,
  howBrightnessChanged,
  whyNotAStarInGaia,
} from "./variability";

/** What the panel says about a star, in sentences. */
export interface Description {
  /** The kind of star SIMBAD lists it as, such as "A young star". */
  kind?: string;
  /** How far away it is, or why its distance doesn't apply. */
  where: string;
  notable?: string;
  /** The stars that belong with it, whose catalog is then credited. */
  companions?: SentencePart[];
  context?: string;
  /** The combination of observations in the development report. */
  rule?: string;
  /** How well its distance is known, and the range the dashed line shows. */
  certainty?: string;
}

export function describeStar(
  star: ChosenStar,
  object: Photographed,
): Description {
  const { details } = star;
  const mislabeled = tooBrightForWhiteDwarf(star);
  const kind = mislabeled ? undefined : listedKind(details);
  const notAStar = whyNotAStar(details);
  if (notAStar) {
    const description: Description = { kind, where: notAStar };
    if (import.meta.env.DEV) description.rule = "Galaxy identification";
    return description;
  }

  const distinction = details?.distinction;
  const location = distinction && distinctions[distinction];
  const variable = changesBrightness(details) ? details.variable : undefined;
  const temperature = temperatureFromType(details)
    ? {
        ...(import.meta.env.DEV && { rule: "O star" }),
        text: howHotForType(details?.spectralType),
      }
    : howHotByGaia(details);
  const notable =
    [
      temperature?.text,
      details?.solar && compareWithSun(details.solar),
      variable && howBrightnessChanged(variable),
    ]
      .filter(Boolean)
      .join(" ") || undefined;
  const redDwarf = isRedDwarf({ ...star, distance: star.likely });
  const companions = details && companionsSentence(details, { redDwarf });
  const explained = mislabeled
    ? undefined
    : explainKind(details?.kind, {
        hasObservation: !!notable,
        varies: !!variable,
      });
  const planets = details && planetsSentence(details);
  const motion = motionSentence(star);
  const description: Description = {
    // The sentences about its motion and about red dwarfs say the same as
    // these kinds.
    kind:
      (motion && details?.kind === "PM*") ||
      (redDwarf && details?.kind === "LM*")
        ? undefined
        : kind,
    where: [whereIs(star, object), location].filter(Boolean).join(" "),
    notable,
    companions,
    context:
      [planets, redDwarf && ABOUT_RED_DWARFS, explained, motion]
        .filter(Boolean)
        .join(" ") || undefined,
    certainty: distanceCertainty(star),
  };
  if (import.meta.env.DEV) {
    description.rule =
      [
        distinction,
        temperature?.rule,
        details?.solar && "Width and luminosity",
        variable && "Variability " + variable,
        companions && "Companions",
        planets && "Planets",
        redDwarf && "Red dwarf",
        explained && "Classification " + details?.kind,
        motion && "Motion",
      ]
        .filter(Boolean)
        .join(" + ") || undefined;
  }
  return description;
}

const ABOUT_RED_DWARFS =
  "It’s a red dwarf, a small, cool star. They’re the most common kind in our galaxy, yet none is bright enough to see by eye.";

const whyNotAStar = (details?: StarDetails) =>
  whyNotAStarInGaia(details) ?? whyNotAStarInSimbad(details);

export function stellarRange(star: ChosenStar) {
  return whyNotAStar(star.details) ? undefined : star;
}

export function starTag(star: ChosenStar) {
  return (
    nameOf(star.details) ??
    (stellarRange(star) ? distanceTag(star) : "This object")
  );
}

const distinctions = {
  nearest: "Probably the nearest star here with a reliable distance.",
  near: "Among stars here with reliable distances, it’s in the nearest 1%.",
  bright:
    "It’s among Gaia’s ten brightest stars here, yet farther away than most with reliable distances.",
};
