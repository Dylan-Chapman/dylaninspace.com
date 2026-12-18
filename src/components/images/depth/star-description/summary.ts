/** The star panel's summary: the kind of star, where it is, and at most one more sentence. */
import type { StarDetails } from "@/utils/stars";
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
  /** How Gaia saw its brightness change, or how hot it is, if anything. */
  notable?: string;
  /** How well its distance is known, and the range the dashed line shows. */
  certainty?: string;
}

export function describeStar(
  star: ChosenStar,
  object: Photographed,
): Description {
  const notAStar = whyNotAStar(star.details);
  return {
    kind: listedKind(star.details),
    where: notAStar ?? whereIs(star, object),
    // Once the summary says the object isn't a star, a sentence that
    // describes it as one would contradict that.
    notable: notAStar ? undefined : notableAbout(star.details),
    certainty: notAStar ? undefined : distanceCertainty(star),
  };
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

function notableAbout(details?: StarDetails) {
  if (temperatureFromType(details)) return howHotForType(details?.spectralType);
  if (changesBrightness(details)) return howBrightnessChanged(details.variable);
  return howHotByGaia(details);
}
