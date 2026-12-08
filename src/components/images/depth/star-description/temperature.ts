/** How hot a star is, from Gaia's fits of its spectrum or from its spectral type. */
import type { StarDetails } from "@/utils/stars";
import { changesBrightness } from "./variability";

// A star at least this hot, in kelvin, is called hot and compared with the
// Sun's surface.
const HOT = 10_000;
const SUN = 5772;
const NUMBERS: Record<number, string> = {
  2: "two",
  3: "three",
  4: "four",
  5: "five",
  6: "six",
  7: "seven",
  8: "eight",
  9: "nine",
};
const inWords = (n: number) => NUMBERS[n] ?? String(n);

// Gaia's two fits disagree when one is more than a third hotter than the
// other. Dust in front of a hot star can make it look like a cooler one to
// the general fit, but the hot-star fit is sometimes far too hot as well, so
// then the hot-star fit is taken only if the star is hot by both, or if SIMBAD
// lists it as type O or B, which are always hot.
const DISAGREE = 4 / 3;
const HOT_TYPE = /^[OB]/;

// Gaia's fits put O stars well below their real temperatures, and it has no
// fit at all for some of the brightest, so an O star's temperature comes from
// its spectral type instead. Martins, Schaerer and Hillier (2005) fit a
// straight line to the temperatures of O3 to O9.5 stars in the Milky Way,
// separately for dwarfs, giants and supergiants: the temperature is the first
// number less the second times the subtype.
const O_SCALES = {
  dwarf: [50_838, 1995],
  giant: [50_882, 2115],
  supergiant: [47_666, 1811],
};

/**
 * How well Gaia's fits pin down a star's temperature: well enough to give as
 * one number, only to a wide range, or not at all, because its two fits
 * disagree. Temperatures are in kelvin, and pairs are given coolest first.
 */
export type GaiaTemperature =
  | { kelvin: number }
  | { range: [number, number] }
  | { either: [number, number] };

/**
 * A star's temperature from Gaia's fits. Where it has both, the hot-star fit
 * is taken unless they disagree, since the general fit puts hot stars too
 * cool.
 */
export function gaiaTemperature({
  temperature: general,
  temperatureRange,
  hotStarTemperature: hot,
  hotStarTemperatureRange,
  spectralType,
}: StarDetails): GaiaTemperature | undefined {
  if (general !== undefined && hot !== undefined) {
    const coolest = Math.min(general, hot);
    const hottest = Math.max(general, hot);
    if (hottest <= DISAGREE * coolest) return { kelvin: hot };
    if (coolest < HOT && !HOT_TYPE.test(spectralType ?? "")) {
      return { either: [coolest, hottest] };
    }
  }
  const kelvin = hot ?? general;
  const range = hot !== undefined ? hotStarTemperatureRange : temperatureRange;
  if (kelvin === undefined) return undefined;
  return range ? { range } : { kelvin };
}

/**
 * The surface temperature of an O star from its spectral type, such as
 * "O5V((f))z", in kelvin. A type with no luminosity class is taken to be a
 * dwarf, as most O stars are.
 */
export function temperatureOfType(spectralType?: string) {
  const match = spectralType?.match(/^O(\d+(?:\.\d+)?)\s*(IV|V|III|II|I)?/);
  if (!match) return undefined;
  const size =
    match[2] === "I"
      ? "supergiant"
      : match[2]?.startsWith("II")
        ? "giant"
        : "dwarf";
  const [hottest, perSubtype] = O_SCALES[size];
  const subtype = Math.min(Math.max(Number(match[1]), 3), 9.5);
  return Math.round(hottest - perSubtype * subtype);
}

/**
 * Whether the summary gives an O star's temperature from its spectral type,
 * which it does unless it says how the star's brightness changed instead.
 * The details then leave out Gaia's temperature, which is far too cool and
 * would contradict it.
 */
export const temperatureFromType = (details?: StarDetails) =>
  temperatureOfType(details?.spectralType) !== undefined &&
  !changesBrightness(details);

/** A sentence saying how hot an O star's spectral type says it is. */
export function howHotForType(spectralType?: string) {
  const kelvin = temperatureOfType(spectralType);
  if (kelvin === undefined) return undefined;
  return `Its spectrum shows it’s one of the hottest kinds of star, ${asHotAsTheSun(kelvin)}.`;
}

/** A sentence saying how hot Gaia's fits say a star is, if it's hot or may be. */
export function howHotByGaia(details?: StarDetails) {
  const gaia = details && gaiaTemperature(details);
  if (!gaia) return undefined;
  if ("either" in gaia) {
    return gaia.either[1] >= HOT
      ? "It may be a hot star, though Gaia’s two estimates of its temperature disagree."
      : undefined;
  }
  // A star is called hot only if all of its likely range is.
  const [low, high] = "range" in gaia ? gaia.range : [gaia.kelvin, gaia.kelvin];
  if (low >= HOT) return `It’s a hot star, ${asHotAsTheSun(low, high)}.`;
}

/** How many times as hot as the Sun's surface a temperature, or a range of them, is. */
function asHotAsTheSun(low: number, high = low) {
  const fewest = Math.round(low / SUN);
  const most = Math.round(high / SUN);
  const times =
    fewest !== most
      ? `${inWords(fewest)} to ${inWords(most)} times`
      : fewest === 2
        ? "about twice"
        : `about ${inWords(fewest)} times`;
  return `${times} as hot as the Sun at its surface`;
}
