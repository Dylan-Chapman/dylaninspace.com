/** Describe where a star is, what it is, what's around it and what it does. */
import { isRedDwarf } from "@/utils/red-dwarf";
import type { StarDetails } from "@/utils/stars";
import type { ChosenStar } from "./chosen-star";
import { companionsSentence } from "./companions";
import {
  distanceCertainty,
  distanceTag,
  whereIs,
  type Photographed,
} from "./distance";
import { galaxyLabel, whyNotAStar } from "./galaxies";
import { kindLabel, knownKind } from "./kinds";
import { motionSentence } from "./motion";
import { nameOf } from "./names";
import { natureOf } from "./nature";
import { planetsSentence, sayPlanetsDimStar } from "./planets";
import { paragraph, present, sentence, type Sentence } from "./sentences";
import { howBrightnessChanges } from "./variability";
import { tooBrightForWhiteDwarf } from "./white-dwarf";

/** What the panel says about a star, in sentences. */
export interface Description {
  /** The kind of star SIMBAD lists it as, such as "A young star". */
  kind?: string;
  /** How far away it is, or why its distance doesn't apply. */
  where: Sentence[];
  /** What it is: how hot, wide and bright, and what its kind means. */
  nature: Sentence[];
  /** The stars that belong with it, whose catalog is then credited. */
  companions?: Sentence;
  planets?: Sentence;
  /** What it does: how its brightness changes, and how fast it moves. */
  behavior: Sentence[];
  /** How well its distance is known, and the range the dashed line shows. */
  certainty?: string;
}

const inOrder = ({
  where,
  nature,
  companions,
  planets,
  behavior,
}: Description) => [where, nature, present([companions, planets]), behavior];

/** The description's paragraphs, in the order the reader sees them. */
export const paragraphsOf = (description: Description) =>
  inOrder(description)
    .filter((sentences) => sentences.length)
    .map(paragraph);

/** The rules that chose the sentences, for the development report. */
export const rulesOf = (description: Description) =>
  present(
    inOrder(description)
      .flat()
      .map(({ rule }) => rule),
  );

export function describeStar(
  star: ChosenStar,
  object: Photographed,
): Description {
  const { details } = star;
  const notAStar = whyNotAStar(details);
  if (notAStar)
    return {
      kind: labelOf(details),
      where: [{ rule: "Galaxy identification", text: notAStar }],
      nature: [],
      behavior: [],
    };

  const where: Sentence = { text: whereIs(star, object) };
  const certainty = distanceCertainty(star);
  if (!details) return { where: [where], nature: [], behavior: [], certainty };

  const { distinction, variable } = details;
  const redDwarf = isRedDwarf({ ...star, distance: star.likely });
  const nature = natureOf(details, redDwarf);
  const planets = sentence("Planets", planetsSentence(details));
  const change = sentence(
    `Variability ${variable ?? details.kind}`,
    howBrightnessChanges(details),
  );
  const motion = sentence("Motion", motionSentence(star));

  // What another sentence already says, or shows to be wrong, is left out.
  const wrongKind = tooBrightForWhiteDwarf(star);
  const labelRepeats =
    (details.kind === "PM*" && motion) || (details.kind === "LM*" && redDwarf);
  const kind = knownKind(details.kind);
  const meaningRepeats =
    kind?.meansOnlyAlone && (nature.length > 0 || change !== undefined);
  const meaningIsWrong =
    wrongKind || kind?.exceptTypes?.test(details.spectralType ?? "");
  const dimmingRepeats = variable === "EP" && sayPlanetsDimStar(details);

  return {
    kind: wrongKind || labelRepeats ? undefined : labelOf(details),
    where: present([
      where,
      distinction && { rule: distinction, text: DISTINCTIONS[distinction] },
    ]),
    nature: present([
      ...nature,
      meaningIsWrong || meaningRepeats
        ? undefined
        : sentence(`Classification ${details.kind}`, kind?.means),
    ]),
    companions: sentence(
      "Companions",
      companionsSentence(details, { redDwarf }),
    ),
    planets,
    behavior: present([dimmingRepeats ? undefined : change, motion]),
    certainty,
  };
}

/** What SIMBAD lists the object as, such as "A young star" or "A galaxy". */
function labelOf(details?: StarDetails) {
  if (!details?.kind) return undefined;
  const label = galaxyLabel(details) ?? kindLabel(details.kind);
  return label && label[0].toUpperCase() + label.slice(1);
}

export function stellarRange(star: ChosenStar) {
  return whyNotAStar(star.details) ? undefined : star;
}

export function starTag(star: ChosenStar) {
  return (
    nameOf(star.details) ??
    (stellarRange(star) ? distanceTag(star) : "This object")
  );
}

const DISTINCTIONS = {
  nearest: "Probably the nearest star here with a reliable distance.",
  near: "It’s closer to us than 99% of the stars here with reliable distances.",
  bright:
    "It’s among Gaia’s ten brightest stars here, yet farther away than most with reliable distances.",
};
