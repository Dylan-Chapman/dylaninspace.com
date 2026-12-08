/**
 * What the 3D view's panel says about a star the reader chooses. Its summary
 * gives the kind of star SIMBAD lists it as, its name if astronomers have
 * written about it often, how far away it is, and at most one more sentence:
 * the most notable thing Gaia found about it, or, for an O star, how hot its
 * spectral type says it is. Its details say how well Gaia could tell the
 * distance, then what Gaia measured and SIMBAD lists, each with a link to look
 * the star up.
 *
 * Each sentence comes from one measurement, so the same kind of star is
 * always described the same way. A temperature Gaia can't pin down is never
 * given as one number, and a star is called hot only if all of Gaia's
 * estimates of its temperature agree that it is.
 */
import type { StarDetails } from "@/utils/stars";

/** A chosen star, as the panel describes it. */
export interface ChosenStar {
  /** Its most likely distance and the range it probably lies in, in light-years. */
  likely: number;
  nearest: number;
  farthest: number;
  /** Its brightness as Gaia's G magnitude. */
  magnitude: number;
  /** More of Gaia's measurements, and what SIMBAD lists, when the image has them. */
  details?: StarDetails;
}

/** The photographed object, which the star is placed in front of or behind. */
export interface Photographed {
  distance: number;
  name: string;
}

// A word joiner after the hyphen keeps "light-years" on one line. A
// non-breaking hyphen would too, but some fonts lack it and borrow another
// font's.
export const LIGHT_YEARS = "light-⁠years";

/**
 * A number of light-years written out, as "2,870", rounded to the nearest ten
 * or, when it's uncertain by more than a hundred, as coarsely as that
 * uncertainty: to the nearest hundred, thousand and so on. It's never rounded
 * past its own first digit, so 4,300 stays 4,000 however uncertain it is,
 * rather than becoming 0. Pass a finer step than ten to round more finely.
 */
export function roughly(lightYears: number, uncertainty = 0, finest = 10) {
  const power = (x: number) => 10 ** Math.floor(Math.log10(Math.max(x, 1)));
  const step = Math.max(
    finest,
    Math.min(power(uncertainty), power(lightYears)),
  );
  return (Math.round(lightYears / step) * step).toLocaleString("en-US");
}

// A star whose likely distances span less than this share of its distance is
// described as precisely measured, since its dashed line is too short to see
// from most of the way.
const PRECISE = 0.03;
// How well Gaia measured a star's parallax, as the parallax over its
// uncertainty: at least 10 is measured well, at least 3 roughly, and at least
// 1 only just. Below that, the distance is mostly an estimate.
const MEASURED_WELL = 10;
const MEASURED_ROUGHLY = 3;
const MEASURED_AT_ALL = 1;
// Above this RUWE, Gaia's measurements fit a single star poorly.
const POOR_FIT = 1.4;
// A star at least this hot, in kelvin, is described as hot, and compared with
// the Sun's surface.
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

/**
 * How many times as hot as the Sun's surface a temperature is, as "about
 * three times as hot as the Sun at its surface", or, for a range that rounds
 * to two numbers, "two to three times as hot".
 */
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

// Gaia's two fits of a star's temperature disagree when one is more than a
// third hotter than the other, as when the general fit puts a star below
// 7,500 K and the hot-star fit above 10,000 K. Then the hot-star fit is taken
// only if the star is hot either way, or if SIMBAD lists it as type O or B,
// which are always hot. Otherwise both are given: dust in front of a hot star
// can make it look like a cooler one, which misleads the general fit, but the
// hot-star fit is sometimes far too hot as well.
const DISAGREE = 4 / 3;
const HOT_TYPE = /^[OB]/;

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

// Gaia's fits of a star's spectrum put the hottest stars, the O types, well
// below their real temperatures, and it has no fit at all for some of the
// brightest. For an O star SIMBAD gives a spectral type for, the summary uses
// the temperature astronomers find for that type instead. Martins, Schaerer
// and Hillier (2005) fit a straight line to the temperatures found for O3 to
// O9.5 stars in the Milky Way, separately for dwarfs, giants and supergiants:
// the temperature is the first number less the second times the subtype.
const O_SCALES = {
  dwarf: [50_838, 1995],
  giant: [50_882, 2115],
  supergiant: [47_666, 1811],
};

/**
 * The surface temperature of an O star from its spectral type, such as
 * "O5V((f))z", in kelvin, or nothing for another kind of star or a type
 * without a number. A type past O3 or O9.5 gets the temperature at that end,
 * since the line fits only the types between. A type with no luminosity class
 * is taken to be a dwarf, as most O stars are.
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
 * The kinds of change in brightness Gaia classifies stars by, under the names
 * Gaia gives them: what the star varies like, for the list of measurements,
 * and what Gaia saw, to say in the panel.
 */
const VARIABLES: Record<string, { name: string; saw: string }> = {
  ECL: {
    name: "an eclipsing pair",
    saw: "Gaia saw it dim at regular intervals, as a pair of stars does when one passes in front of the other.",
  },
  ELL: {
    name: "a close pair",
    saw: "Gaia saw its brightness rise and fall smoothly, as a pair of stars does when they’re so close that each pulls the other out of round.",
  },
  RS: {
    name: "a star with large spots",
    saw: "Gaia saw its brightness waver, as a star’s does when large dark spots on it turn in and out of view.",
  },
  SOLAR_LIKE: {
    name: "the Sun",
    saw: "Gaia saw its brightness waver slightly, as the Sun’s does when sunspots turn in and out of view.",
  },
  "DSCT|GDOR|SXPHE": {
    name: "a gently pulsing star",
    saw: "Gaia saw it brighten and dim slightly over hours or days, as a star does when it gently pulses.",
  },
  BCEP: {
    name: "a β Cephei star",
    saw: "Gaia saw it brighten and dim every few hours, as a hot, heavy star does when it pulses.",
  },
  SPB: {
    name: "a slowly pulsing hot star",
    saw: "Gaia saw it brighten and dim over a few days, as a hot star does when it slowly pulses.",
  },
  CEP: {
    name: "a Cepheid",
    saw: "Gaia saw it brighten and dim over days, as a giant star does when it swells and shrinks.",
  },
  RR: {
    name: "an RR Lyrae star",
    saw: "Gaia saw it brighten and dim in less than a day, as an old, pulsing star does.",
  },
  LPV: {
    name: "a cool giant that swells and shrinks",
    saw: "Gaia saw it brighten and dim over months, as a cool giant does when it swells and shrinks.",
  },
  YSO: {
    name: "a young star",
    saw: "Gaia saw its brightness change unevenly, as a young star’s does while it’s still forming and drawing in gas.",
  },
  "BE|GCAS|SDOR|WR": {
    name: "a hot star throwing off gas",
    saw: "Gaia saw its brightness change unevenly, as a hot, heavy star’s does when it throws off gas.",
  },
  "ACV|CP|MCP|ROAM|ROAP|SXARI": {
    name: "a star with a patchy surface",
    saw: "Gaia saw its brightness change slightly as it spins, as a star’s does when its surface has patches of unusual elements.",
  },
  CV: {
    name: "a star pulling gas from a partner",
    saw: "Gaia saw it flare up, as a pair of stars does when one pulls gas from the other.",
  },
  AGN: {
    name: "a galaxy’s bright center",
    saw: "Gaia’s measurements suggest this isn’t a star at all, but the bright center of a galaxy far beyond the Milky Way, so the distance shown for it doesn’t apply.",
  },
};

/**
 * The kinds of object SIMBAD lists stars as, under SIMBAD's codes, in plain
 * words. A code ending in "?" is a kind SIMBAD isn't sure of. A plain star,
 * which SIMBAD lists as "*", and any kind not here, has no kind in the panel.
 */
const KINDS: Record<string, string> = {
  "Y*O": "a young star",
  "Y*?": "possibly a young star",
  "TT*": "a young star like the Sun once was",
  "TT?": "possibly a young star like the Sun once was",
  "Or*": "a young star whose brightness varies",
  "Ae*": "a young hot star",
  "Ae?": "possibly a young hot star",
  "Em*": "a star with glowing gas around it",
  "Be*": "a hot star throwing off gas",
  "Be?": "possibly a hot star throwing off gas",
  "Ma*": "a massive star",
  "s*b": "a blue supergiant",
  "s*y": "a yellow supergiant",
  "s*r": "a red supergiant",
  "**": "a double or multiple star",
  "SB*": "a pair too close to see apart",
  "El*": "a close pair",
  "EB*": "an eclipsing pair",
  "EB?": "possibly an eclipsing pair",
  "RS*": "a star with large spots",
  "BY*": "a star with large spots",
  "Ro*": "a star with large spots",
  "RG*": "a red giant",
  "HB*": "an aging giant",
  "Ev*": "an aging star",
  "AB*": "an aging red giant",
  "AB?": "possibly an aging red giant",
  "LP*": "a cool giant that swells and shrinks",
  "LP?": "possibly a cool giant that swells and shrinks",
  "Mi*": "a cool giant that swells and shrinks",
  "C*": "a carbon star",
  "C*?": "possibly a carbon star",
  "WD*": "a white dwarf",
  "WD?": "possibly a white dwarf",
  "HS*": "a hot subdwarf",
  "BD*": "a brown dwarf",
  "LM*": "a small, cool star",
  "PM*": "a star moving quickly across the sky",
  "V*": "a variable star",
  "Pu*": "a pulsing star",
  "Er*": "a star that flares",
  "Ir*": "a star whose brightness varies unevenly",
  "dS*": "a gently pulsing star",
  "bC*": "a β Cephei star",
  "bC?": "possibly a β Cephei star",
  "Ce*": "a Cepheid",
  "Ce?": "possibly a Cepheid",
  "RR*": "an RR Lyrae star",
  "RR?": "possibly an RR Lyrae star",
  "Pe*": "a star with unusual elements at its surface",
  "Sy?": "possibly a white dwarf with a giant partner",
  X: "a source of X-rays",
  Rad: "a source of radio waves",
  NIR: "a source of infrared light",
  G: "a galaxy",
  "G?": "possibly a galaxy",
  EmG: "a galaxy",
  SBG: "a galaxy",
  rG: "a galaxy",
  QSO: "a galaxy’s bright center",
  "Q?": "possibly a galaxy’s bright center",
  AGN: "a galaxy’s bright center",
  "AG?": "possibly a galaxy’s bright center",
  Sy1: "a galaxy’s bright center",
  Sy2: "a galaxy’s bright center",
  SyG: "a galaxy’s bright center",
  LIN: "a galaxy’s bright center",
  Bla: "a galaxy’s bright center",
  BLL: "a galaxy’s bright center",
  "BL?": "possibly a galaxy’s bright center",
  "Bz?": "possibly a galaxy’s bright center",
};
// The kinds above that lie far beyond the Milky Way, where a star's distance
// doesn't apply.
const BEYOND = new Set(
  "G G? EmG SBG rG QSO Q? AGN AG? Sy1 Sy2 SyG LIN Bla BLL BL? Bz?".split(" "),
);

// A star SIMBAD lists in at least this many papers is called by its name in
// the panel, since it's likely to be one astronomers know.
const WELL_KNOWN = 10;

/**
 * A star's name, for the panel's heading, if astronomers have written about
 * it often. Other stars are just "this star".
 */
export function nameOf(details?: StarDetails) {
  const { simbad, papers = 0 } = details ?? {};
  return simbad && papers >= WELL_KNOWN && !simbad.startsWith("Gaia DR3")
    ? simbad
    : undefined;
}

/** What the panel says about a star, in sentences. */
export interface Description {
  /** The kind of star SIMBAD lists it as, such as "A young star". */
  kind?: string;
  /** How far away it is, or why its distance doesn't apply. */
  where: string;
  /** The most notable thing Gaia found about it, or how hot its spectral type says it is, if anything. */
  notable?: string;
  /** How well its distance is known, and the range the dashed line shows. */
  certainty: string;
}

/** What the panel says about a star. */
export function describeStar(
  star: ChosenStar,
  object: Photographed,
): Description {
  const { details } = star;
  // A galaxy's kind is left out when Gaia measured a distance that puts it
  // inside the Milky Way, so the label doesn't contradict that distance.
  const kind =
    details?.kind && (!BEYOND.has(details.kind) || isBeyond(details))
      ? KINDS[details.kind]
      : undefined;
  return {
    kind: kind && kind[0].toUpperCase() + kind.slice(1),
    where: whereIs(star, object),
    notable: notableAbout(star),
    certainty: certainty(star),
  };
}

/**
 * Why the distance shown doesn't apply, when the object isn't a star or
 * possibly isn't: Gaia classifies it as a galaxy's bright center, or SIMBAD
 * lists it as an object far beyond the Milky Way. Nothing for a star.
 */
function whyNotAStar(details?: StarDetails) {
  if (details?.variable === "AGN") return VARIABLES.AGN.saw;
  if (details?.kind && isBeyond(details)) {
    const name = KINDS[details.kind].replace(/^possibly /, "");
    return details.kind.endsWith("?")
      ? `SIMBAD lists this as possibly not a star but ${name} far beyond the Milky Way, in which case the distance shown for it doesn’t apply.`
      : `SIMBAD lists this not as a star but as ${name} far beyond the Milky Way, so the distance shown for it doesn’t apply.`;
  }
}

function whereIs(star: ChosenStar, object: Photographed) {
  const { likely, nearest, farthest, details } = star;
  const notAStar = whyNotAStar(details);
  if (notAStar) return notAStar;
  const uncertainty = uncertaintyOf(star);
  const where =
    nearest <= object.distance && object.distance <= farthest
      ? `perhaps as far away as ${object.name} itself`
      : `${roughly(Math.abs(object.distance - likely), uncertainty)} ${LIGHT_YEARS} ${likely < object.distance ? "in front of" : "behind"} ${object.name}`;
  return `It’s about ${roughly(likely, uncertainty)} ${LIGHT_YEARS} from Earth, ${where}.`;
}

// A star whose brightness Gaia saw change gets a sentence about that rather
// than one about its temperature. Gaia's galaxy centers are described where
// the distance would be, so they're left out here.
const changesBrightness = (
  details?: StarDetails,
): details is StarDetails & { variable: string } =>
  !!details?.variable && details.variable !== "AGN";

function notableAbout({ details }: ChosenStar) {
  // Once the summary says the object isn't a star, a sentence that describes
  // it as one, by how it varies or how hot it is, would contradict that.
  if (whyNotAStar(details)) return undefined;
  if (changesBrightness(details)) {
    return (
      VARIABLES[details.variable]?.saw ??
      "Gaia saw its brightness change over time."
    );
  }
  const fromType = temperatureOfType(details?.spectralType);
  if (fromType) {
    return `Its spectrum shows it’s one of the hottest kinds of star, ${asHotAsTheSun(fromType)}.`;
  }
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

/** How far a star's distance could be off either way: half its range, in light-years. */
export const uncertaintyOf = ({
  nearest,
  farthest,
}: {
  nearest: number;
  farthest: number;
}) => (farthest - nearest) / 2;

// How well the star's distance is known, and why. A poor fit comes first,
// since then even a narrow range can't be trusted.
function certainty(star: ChosenStar) {
  const { likely, nearest, farthest, details } = star;
  const uncertainty = uncertaintyOf(star);
  // A short dashed line is written to the light-year, so that its two ends
  // aren't the same number.
  const finest = farthest - nearest < 20 ? 1 : 10;
  const from = roughly(nearest, uncertainty, finest);
  const to = `${roughly(farthest, uncertainty, finest)} ${LIGHT_YEARS}`;
  if ((details?.ruwe ?? 0) > POOR_FIT) {
    return `The dashed line runs from ${from} to ${to}, but Gaia’s measurements of it don’t fit a single star well, often a sign of a close companion, so its distance may be even less certain than that.`;
  }
  if (farthest - nearest < PRECISE * likely) {
    return `Gaia measured its distance to within about ${roughly(Math.max(10, uncertainty))} ${LIGHT_YEARS}.`;
  }
  if (!details) {
    return `The dashed line shows the uncertainty in its distance: between ${from} and ${to} away.`;
  }
  const strength = parallaxStrength(details) ?? 0;
  if (strength >= MEASURED_WELL) {
    return `Gaia measured its distance well: the dashed line shows it’s between ${from} and ${to} away.`;
  }
  if (strength >= MEASURED_ROUGHLY) {
    return `Gaia measured its distance only roughly, so the dashed line runs from ${from} to ${to}.`;
  }
  if (strength >= MEASURED_AT_ALL) {
    return `Gaia could only just measure its distance, so the dashed line runs all the way from ${from} to ${to}.`;
  }
  const basis = details.fromParallaxAlone
    ? "how stars are usually spread in this direction"
    : "its color and brightness, and from how stars are usually spread in this direction";
  return `It’s too far or too faint for Gaia to measure its distance directly, so the dashed line, from ${from} to ${to}, is an estimate from ${basis}.`;
}

// SIMBAD sometimes lists a star as a galaxy from a single survey, so its word
// is taken only when Gaia couldn't measure a parallax either, as it couldn't
// for something that far away.
const isBeyond = (details: StarDetails) =>
  details.kind !== undefined &&
  BEYOND.has(details.kind) &&
  (parallaxStrength(details) ?? 0) < MEASURED_ROUGHLY;

const parallaxStrength = ({ parallax, parallaxError }: StarDetails) =>
  parallax !== undefined && parallaxError
    ? parallax / parallaxError
    : undefined;

/**
 * What the panel lists about a star, by source, by name and with their
 * labels, in the order it lists them. The kind of star SIMBAD lists it as is
 * in the panel's summary instead.
 */
export const MEASUREMENTS = {
  gaia: [
    ["gaia", "Gaia DR3"],
    ["brightness", "Brightness"],
    ["temperature", "Temperature"],
    ["parallax", "Parallax"],
    ["fit", "Fit to one star"],
    ["variable", "Varies like"],
  ],
  simbad: [
    ["simbad", "Known as"],
    ["spectralType", "Spectral type"],
    ["papers", "Studied in"],
  ],
} as const;
type Measurement = (typeof MEASUREMENTS)[keyof typeof MEASUREMENTS][number][0];

/**
 * What Gaia measured and SIMBAD lists about a star, written out, leaving out
 * what's missing. A star's name in SIMBAD is left out if it's the star's
 * Gaia DR3 name, or if the panel's heading already gives it.
 */
export function measurementsOf({
  magnitude,
  details,
}: ChosenStar): Partial<Record<Measurement, string>> {
  if (!details) return {};
  const {
    gaia,
    parallax,
    parallaxError,
    ruwe,
    variable,
    simbad,
    spectralType,
    papers,
  } = details;
  // When the summary gives an O star's temperature from its spectral type,
  // Gaia's is left out, since it's far too cool and would contradict it.
  const temperature =
    temperatureOfType(spectralType) && !changesBrightness(details)
      ? undefined
      : gaiaTemperature(details);
  const kelvin = (t: number) => t.toLocaleString("en-US");
  return {
    gaia,
    brightness: `magnitude ${magnitude.toFixed(1)}`,
    temperature:
      temperature &&
      ("either" in temperature
        ? `${kelvin(temperature.either[0])} K or ${kelvin(temperature.either[1])} K (two estimates that disagree)`
        : "range" in temperature
          ? `${kelvin(temperature.range[0])}–${kelvin(temperature.range[1])} K`
          : `${kelvin(temperature.kelvin)} K`),
    parallax:
      parallax === undefined || parallaxError === undefined
        ? undefined
        : `${parallax.toFixed(3)} ± ${parallaxError.toFixed(3)} mas`,
    fit:
      ruwe === undefined
        ? undefined
        : `${ruwe > POOR_FIT ? "poor" : "good"} (RUWE ${ruwe.toFixed(2)})`,
    variable: variable && (VARIABLES[variable]?.name ?? variable),
    simbad:
      simbad?.startsWith("Gaia DR3") || nameOf(details) ? undefined : simbad,
    spectralType,
    papers:
      papers === undefined
        ? undefined
        : `${papers.toLocaleString("en-US")} ${papers === 1 ? "paper" : "papers"}`,
  };
}

/**
 * Where to look a star up, by source: Gaia's entry for it in VizieR, and
 * SIMBAD's entry for a star SIMBAD lists.
 */
export function lookUp({ gaia, simbad }: StarDetails) {
  return {
    gaia: `https://vizier.cds.unistra.fr/viz-bin/VizieR-5?-source=I/355/gaiadr3&Source=${gaia}`,
    simbad:
      simbad &&
      `https://simbad.cds.unistra.fr/simbad/sim-id?Ident=${encodeURIComponent(`Gaia DR3 ${gaia}`)}`,
  };
}
