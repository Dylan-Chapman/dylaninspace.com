/** Describe a star's location, its properties and what its classification means. */
import type { StarDetails } from "@/utils/stars";
import { compareWithSun } from "./solar";
import { explainKind } from "./classification";
import { companionsInWords } from "./companions";
import type { ChosenStar } from "./chosen-star";
import {
  distanceCertainty,
  distanceTag,
  whereIs,
  type Photographed,
} from "./distance";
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
  context?: string;
  /** The combination of observations in the development report. */
  rule?: string;
  /** How well its distance is known, and the range the dashed line shows. */
  certainty?: string;
  /** Whether it mentions companions, whose catalog is then credited. */
  hasCompanions?: boolean;
}

export function describeStar(
  star: ChosenStar,
  object: Photographed,
): Description {
  const { details } = star;
  const kind = listedKind(details);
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
  const companions = details && companionsInWords(details);
  const explanation = explainKind(details?.kind, {
    hasObservation: !!notable,
    varies: !!variable,
  });
  const context =
    [companions, explanation].filter(Boolean).join(" ") || undefined;
  const description: Description = {
    kind,
    where: [whereIs(star, object), location].filter(Boolean).join(" "),
    notable,
    context,
    certainty: distanceCertainty(star),
    hasCompanions: !!companions,
  };
  if (import.meta.env.DEV) {
    description.rule =
      [
        distinction,
        temperature?.rule,
        details?.solar && "Width and luminosity",
        variable && "Variability " + variable,
        companions && "Companions",
        explanation && "Classification " + details?.kind,
      ]
        .filter(Boolean)
        .join(" + ") || undefined;
  }
  return description;
}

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
