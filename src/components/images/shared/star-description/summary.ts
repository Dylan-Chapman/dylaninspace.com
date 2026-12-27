/** Describe where a star is, what it is, what's around it and what it does. */
import { isRedDwarf } from "@/utils/red-dwarf";
import type { StarDetails } from "@/utils/stars";
import { tooBrightForWhiteDwarf } from "./classification";
import { companionsSentence, type SentencePart } from "./companions";
import type { ChosenStar } from "./chosen-star";
import {
  distanceCertainty,
  distanceTag,
  whereIs,
  type Photographed,
} from "./distance";
import { motionSentence } from "./motion";
import { natureOf } from "./nature";
import { planetsSentence } from "./planets";
import { listedKind, nameOf, whyNotAStarInSimbad } from "./simbad";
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
  /** What it is: its kind, and how hot, wide and bright it is. */
  nature?: string;
  /** The stars that belong with it, whose catalog is then credited. */
  companions?: SentencePart[];
  planets?: string;
  /** What it does: how its brightness changes, and how fast it moves. */
  behavior?: string;
  /** The combination of observations in the development report. */
  rule?: string;
  /** How well its distance is known, and the range the dashed line shows. */
  certainty?: string;
}

/** The description's paragraphs, in the order the reader sees them. */
export function paragraphsOf({
  where,
  nature,
  companions,
  planets,
  behavior,
}: Description): SentencePart[][] {
  const text = (sentence?: string) => (sentence ? [{ text: sentence }] : []);
  const around =
    companions && planets
      ? [...companions, { text: ` ${planets}` }]
      : (companions ?? text(planets));
  return [text(where), text(nature), around, text(behavior)].filter(
    (paragraph) => paragraph.length,
  );
}

export function describeStar(
  star: ChosenStar,
  object: Photographed,
): Description {
  const { details } = star;
  const kind = tooBrightForWhiteDwarf(star) ? undefined : listedKind(details);
  const notAStar = whyNotAStar(details);
  if (notAStar) {
    const description: Description = { kind, where: notAStar };
    if (import.meta.env.DEV) description.rule = "Galaxy identification";
    return description;
  }

  const distinction = details?.distinction;
  const location = distinction && distinctions[distinction];
  const variable = changesBrightness(details) ? details.variable : undefined;
  const redDwarf = isRedDwarf({ ...star, distance: star.likely });
  const nature = natureOf(star, { redDwarf, varies: !!variable });
  const companions = details && companionsSentence(details, { redDwarf });
  const planets = details && planetsSentence(details);
  // The sentence about its planets already says that they dim it.
  const change =
    variable && !(planets && variable === "EP")
      ? howBrightnessChanged(variable)
      : undefined;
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
    nature: nature.text,
    companions,
    planets,
    behavior: [change, motion].filter(Boolean).join(" ") || undefined,
    certainty: distanceCertainty(star),
  };
  if (import.meta.env.DEV) {
    description.rule =
      [
        distinction,
        ...nature.rules,
        companions && "Companions",
        planets && "Planets",
        change && "Variability " + variable,
        motion && "Motion",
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
