/** How hot a star is, from Gaia's fits of its spectrum or from its spectral type. */
import { countInWords } from "@/utils/number-words";
import type { StarDetails } from "@/utils/stars";

// A star at least this hot, in kelvin, is called hot and compared with the
// Sun's surface.
const HOT = 10_000;
const SUN = 5772;

// Gaia's two fits disagree when one is more than a third hotter than the
// other, often because dust makes a hot star look cooler to the general fit.
// The hot-star fit can be far too hot as well, so then it's trusted only when
// both fits call the star hot, or its type is O or B, which are always hot.
const DISAGREE = 4 / 3;
const HOT_TYPE = /^[OB]/;

// Gaia puts O stars far too cool, so their temperature comes from the
// straight lines Martins, Schaerer and Hillier (2005) fit to O3 to O9.5 stars
// in the Milky Way: the first number less the second times the subtype.
const O_SCALES = {
  dwarf: [50_838, 1995],
  giant: [50_882, 2115],
  supergiant: [47_666, 1811],
};

/** The selected Gaia fit with its own uncertainty, or both estimates when they disagree. */
type GaiaTemperature =
  | {
      kelvin: number;
      range: StarDetails["temperatureRange"];
      fromHotFit: boolean;
    }
  | { either: [number, number] };

/**
 * A star's temperature from Gaia's fits, preferring the hot-star fit, since
 * the general fit puts hot stars too cool.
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
    if (
      hottest > DISAGREE * coolest &&
      coolest < HOT &&
      !HOT_TYPE.test(spectralType ?? "")
    ) {
      return { either: [coolest, hottest] };
    }
  }
  if (hot !== undefined)
    return { kelvin: hot, range: hotStarTemperatureRange, fromHotFit: true };
  if (general !== undefined)
    return { kelvin: general, range: temperatureRange, fromHotFit: false };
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

// Gaia can put O stars far too cool, even when it detects variability.
export const temperatureFromType = (details?: StarDetails) =>
  temperatureOfType(details?.spectralType) !== undefined;

/** A sentence saying how hot an O star's spectral type says it is. */
export function howHotForType(spectralType?: string) {
  const kelvin = temperatureOfType(spectralType);
  if (kelvin === undefined) return undefined;
  return `Its spectrum suggests it’s ${asHotAsTheSun(kelvin)}.`;
}

/** How hot a star is, with the name the development report gives the rule. */
export interface Heat {
  rule: string;
  text?: string;
  /** For a cool star, how much cooler its surface is than the Sun's, in kelvin. */
  degreesCooler?: number;
  asHotAsTheSun?: boolean;
}

/** Compare surface temperatures only when the fits support the comparison. */
export function howHotByGaia(details?: StarDetails): Heat | undefined {
  const gaia = details && gaiaTemperature(details);
  // A nova's light comes from two stars and the gas between them, so a fit to
  // one star's surface doesn't describe it.
  if (!gaia || details.kind === "No*") return undefined;
  if ("either" in gaia) {
    return gaia.either[1] >= HOT
      ? {
          rule: "Possible hot star",
          text: "It may be a hot star, but Gaia’s temperature estimates disagree.",
        }
      : undefined;
  }
  if (gaia.range === null) return;
  // A star is called hot only if all of its likely range is.
  const [low, high] = gaia.range ?? [gaia.kelvin, gaia.kelvin];
  if (low >= HOT)
    return {
      rule: "Hot star",
      text: `Gaia’s estimate suggests it’s ${asHotAsTheSun(low, high)}.`,
    };
  if (
    gaia.range ||
    gaia.fromHotFit ||
    /^[OBA]/.test(details?.spectralType ?? "")
  )
    return;
  if (Math.abs(low - SUN) <= 250)
    return {
      rule: "Near solar temperature",
      asHotAsTheSun: true,
      text: "Its surface appears to be about as hot as the Sun’s.",
    };
  if (low <= 4000) {
    const difference = Math.round((SUN - low) / 500) * 500;
    return {
      rule: "Cool star",
      degreesCooler: difference,
      text: `Gaia puts its surface about ${difference.toLocaleString("en-US")} degrees cooler than the Sun’s.`,
    };
  }
}

/** How many times as hot as the Sun's surface a temperature, or a range of them, is. */
function asHotAsTheSun(low: number, high = low) {
  const fewest = Math.round(low / SUN);
  const most = Math.round(high / SUN);
  const times =
    fewest !== most
      ? `${countInWords(fewest)} to ${countInWords(most)} times`
      : fewest === 2
        ? "about twice"
        : `about ${countInWords(fewest)} times`;
  return `${times} as hot as the Sun’s surface`;
}
