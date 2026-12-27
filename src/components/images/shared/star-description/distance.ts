/** A star's distance in words: how far away it is, and how well Gaia knows. */
import {
  fitsPoorly,
  MEASURED_WELL,
  MEASURED_ROUGHLY,
  parallaxStrength,
} from "@/utils/stellar-distance";
import { withCommas } from "@/utils/number-words";
import { FARTHEST_SAVED } from "@/utils/stars";
import type { ChosenStar } from "./chosen-star";

/** The photographed object, which the star is placed in front of or behind. */
export interface Photographed {
  distance: number;
  /** For several objects, the nearest and farthest of their distances. */
  between?: [number, number];
  name: string;
  galaxy: boolean;
}

// A word joiner keeps "light-years" on one line. A non-breaking hyphen would
// too, but some fonts lack it and borrow another font's.
export const LIGHT_YEARS = "light-\u2060years";

// A star whose likely distances span less than this share of its distance is
// described as precisely measured, since its dashed line is too short to see
// from most of the way.
const PRECISE = 0.03;
// Below this ratio of parallax to uncertainty, the distance is mostly an estimate.
const MEASURED_AT_ALL = 1;

/** A number of light-years rounded as coarsely as its uncertainty. */
function roundedTo(lightYears: number, uncertainty: number, finest: number) {
  const power = (x: number) => 10 ** Math.floor(Math.log10(Math.max(x, 1)));
  const step = Math.max(
    finest,
    Math.min(power(uncertainty), power(lightYears)),
  );
  return Math.round(lightYears / step) * step;
}

/** A number of light-years written out, as "2,870", rounded as coarsely as its uncertainty. */
export const roughly = (lightYears: number, uncertainty = 0, finest = 10) =>
  withCommas(roundedTo(lightYears, uncertainty, finest));

/**
 * A star's distance written out as `roughly` writes it, or as "more than
 * 1,000,000" when it was saved as the farthest a distance can be, since it
 * may then be any distance farther.
 */
const starDistanceInWords = (lightYears: number, uncertainty: number) =>
  lightYears >= FARTHEST_SAVED
    ? `more than ${roughly(FARTHEST_SAVED)}`
    : roughly(lightYears, uncertainty);

/** How far a star's distance could be off either way: half its range, in light-years. */
const uncertaintyOf = ({
  nearest,
  farthest,
}: {
  nearest: number;
  farthest: number;
}) => (farthest - nearest) / 2;

/**
 * A star's tag on the stage, which gives its distance, as "4,500 ly", or the
 * range of an estimate, as "11,000–23,000 ly".
 */
export function distanceTag(star: ChosenStar) {
  if (!isEstimated(star))
    return `${starDistanceInWords(star.likely, uncertaintyOf(star))} ly`;
  const [from, to] = rangeEnds(star).map(withCommas);
  return star.farthest >= FARTHEST_SAVED
    ? `more than ${from} ly`
    : `${from}–${to} ly`;
}

/** The nearest and farthest the object is, which differ only for several objects. */
const endsOf = ({ distance, between = [distance, distance] }: Photographed) =>
  between;

const IN_OUR_GALAXY = "in the Milky Way";

/** Where a star is beside the photographed object: in front of it, behind it, or about as far. */
function besideObject(star: ChosenStar, object: Photographed) {
  const { likely, nearest, farthest } = star;
  // Another galaxy's distance is known to far less than the star's, so how
  // far in front of it the star is would be false precision.
  if (object.galaxy) return IN_OUR_GALAXY;
  // A distance saved as the farthest one can be may be any distance farther.
  if (likely >= FARTHEST_SAVED) return `far behind ${object.name}`;
  // How far the star is from the object is rounded no finer than the
  // object's distance is known, taken as to two significant figures.
  const [front, back] = endsOf(object);
  const objectDistance = Math.min(back, Math.max(front, likely));
  const objectStep = 10 ** Math.floor(Math.log10(objectDistance)) / 10;
  const apart = Math.abs(objectDistance - likely);
  const inRange = nearest <= back && front <= farthest;
  if (inRange || apart < objectStep / 2)
    return `possibly in or near ${object.name}`;
  const side = likely < objectDistance ? "in front of" : "behind";
  // The star's own distance is so uncertain that how far it is from the
  // object would be little more than a guess.
  if (measuredPoorly(star)) return `${side} ${object.name}`;
  return `${roughly(apart, uncertaintyOf(star), objectStep)} ${LIGHT_YEARS} ${side} ${object.name}`;
}

/** Whether a star's distance is a guess, since its parallax is smaller than its uncertainty. */
const isEstimated = ({ details }: ChosenStar) =>
  !!details && parallaxStrength(details) < MEASURED_AT_ALL;

/** Whether a star's distance is little better than a guess. */
const measuredPoorly = ({ details }: ChosenStar) =>
  details?.parallax !== undefined &&
  parallaxStrength(details) < MEASURED_ROUGHLY;

/** The two ends of the range a star's distance probably lies in, rounded as they're written. */
function rangeEnds(star: ChosenStar) {
  const { nearest, farthest } = star;
  // An estimate's ends are rounded outward to two figures, so what's said to
  // be outside the written range is outside the estimate too.
  if (isEstimated(star)) {
    const step = (end: number) =>
      10 ** Math.max(1, Math.floor(Math.log10(end)) - 1);
    return [
      Math.floor(nearest / step(nearest)) * step(nearest),
      Math.ceil(farthest / step(farthest)) * step(farthest),
    ];
  }
  // A short dashed line is written to the light-year, so that its two ends
  // aren't the same number.
  const finest = farthest - nearest < 20 ? 1 : 10;
  return [nearest, farthest].map((end) =>
    roundedTo(end, uncertaintyOf(star), finest),
  );
}

/** The range a star's distance probably lies in, as "11,000 to 23,000 light-years". */
function rangeInWords(star: ChosenStar) {
  const [from, to] = rangeEnds(star).map((end) =>
    end >= FARTHEST_SAVED
      ? `more than ${roughly(FARTHEST_SAVED)}`
      : withCommas(end),
  );
  return `${from} to ${to} ${LIGHT_YEARS}`;
}

/**
 * Where the whole of a star's range is beside the photographed object, going
 * by the range as it's written, so the sentence agrees with its own numbers.
 * A range that includes the object says too little about where the star is.
 */
function rangeBesideObject(star: ChosenStar, object: Photographed) {
  if (object.galaxy) return IN_OUR_GALAXY;
  const [from, to] = rangeEnds(star);
  const [front, back] = endsOf(object);
  if (from > back) return `behind ${object.name}`;
  if (to < front) return `in front of ${object.name}`;
}

/** How far away a star is, from Earth and from the photographed object. */
export function whereIs(star: ChosenStar, object: Photographed) {
  if (isEstimated(star)) {
    const beside = rangeBesideObject(star, object);
    return `Gaia couldn’t pin down its distance. A rough estimate puts it ${rangeInWords(star)} away${beside ? `, ${beside}` : ""}.`;
  }
  const { likely } = star;
  const distance =
    likely >= FARTHEST_SAVED
      ? `More than ${roughly(FARTHEST_SAVED)}`
      : `${measuredPoorly(star) ? "Roughly" : "About"} ${roughly(likely, uncertaintyOf(star))}`;
  return `${distance} ${LIGHT_YEARS} away, ${besideObject(star, object)}.`;
}

/** How well a star's distance is known, and the range its dashed line shows. */
export function distanceCertainty(star: ChosenStar) {
  const { likely, nearest, farthest, details } = star;
  const range = rangeInWords(star);
  // An estimate is said first, since then the dashed line isn't a
  // measurement at all, and a poor fit next, since then even a narrow range
  // can't be trusted.
  if (details && isEstimated(star)) {
    const basis = details.fromParallaxAlone
      ? "how stars are distributed in this direction"
      : "its color and brightness and how stars are distributed in this direction";
    const fit = fitsPoorly(details)
      ? " Gaia’s measurements fit a single star poorly, possibly because of a close companion."
      : "";
    return `The dashed line shows the range of the estimate, which is based on ${basis}.${fit}`;
  }
  if (details && fitsPoorly(details)) {
    return `Gaia’s measurements fit a single star poorly. A close companion could make the distance less certain than the dashed line suggests (${range}).`;
  }
  if (farthest - nearest < PRECISE * likely) {
    return `Gaia measured its distance to within about ${roughly(Math.max(10, uncertaintyOf(star)))} ${LIGHT_YEARS}.`;
  }
  if (!details) {
    return `The dashed line shows the uncertainty in distance, from ${range}.`;
  }
  const strength = parallaxStrength(details);
  const howWell =
    strength >= MEASURED_WELL
      ? "measured the distance well"
      : strength >= MEASURED_ROUGHLY
        ? "measured the distance roughly"
        : "could only just measure the distance";
  return `Gaia ${howWell}. The dashed line spans ${range}.`;
}
