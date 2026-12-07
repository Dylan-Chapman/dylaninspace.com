/**
 * What the 3D view's panel says about a star the reader chooses: a few
 * sentences on how far away it is and how well Gaia could tell, then
 * Gaia's measurements of it, with links to look it up in catalogs.
 *
 * Each sentence comes from one measurement, so the same kind of star is
 * always described the same way. Every star gets a sentence on how well its
 * distance is known; a star that Gaia found unusual gets one more, on the
 * most notable thing Gaia found.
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
  /** More of Gaia's measurements, when the image has them. */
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
 * uncertainty: to the nearest hundred, thousand and so on.
 */
export function roughly(lightYears: number, uncertainty = 0) {
  const step = 10 ** Math.max(1, Math.floor(Math.log10(uncertainty || 1)));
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
const TIMES: Record<number, string> = {
  2: "twice",
  3: "three times",
  4: "four times",
  5: "five times",
  6: "six times",
  7: "seven times",
  8: "eight times",
  9: "nine times",
};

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

/** The panel's sentences about a star. */
export function describeStar(star: ChosenStar, object: Photographed) {
  const { likely, nearest, farthest, details } = star;
  if (details?.variable === "AGN") return VARIABLES.AGN.saw;
  const uncertainty = uncertaintyOf(star);
  const where =
    nearest <= object.distance && object.distance <= farthest
      ? `perhaps as far away as ${object.name} itself`
      : `${roughly(Math.abs(object.distance - likely), uncertainty)} ${LIGHT_YEARS} ${likely < object.distance ? "in front of" : "behind"} ${object.name}`;
  const sentences = [
    `It’s about ${roughly(likely, uncertainty)} ${LIGHT_YEARS} from Earth, ${where}.`,
    certainty(star),
  ];
  if (details?.variable) {
    sentences.push(
      VARIABLES[details.variable]?.saw ??
        "Gaia saw its brightness change over time.",
    );
  } else if (details?.temperature && details.temperature >= HOT) {
    const times = Math.round(details.temperature / SUN);
    sentences.push(
      `It’s a hot star, about ${TIMES[times] ?? `${times} times`} as hot as the Sun at its surface.`,
    );
  }
  return sentences.join(" ");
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
  const from = roughly(nearest, uncertainty);
  const to = `${roughly(farthest, uncertainty)} ${LIGHT_YEARS}`;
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

const parallaxStrength = ({ parallax, parallaxError }: StarDetails) =>
  parallax !== undefined && parallaxError
    ? parallax / parallaxError
    : undefined;

/**
 * The measurements the panel lists, by name and with their labels, in the
 * order it lists them.
 */
export const MEASUREMENTS = [
  ["gaia", "Gaia DR3"],
  ["brightness", "Brightness"],
  ["temperature", "Temperature"],
  ["parallax", "Parallax"],
  ["fit", "Fit to one star"],
  ["variable", "Varies like"],
] as const;
type Measurement = (typeof MEASUREMENTS)[number][0];

/** Gaia's measurements of a star, written out, leaving out the ones it didn't make. */
export function measurementsOf({
  magnitude,
  details,
}: ChosenStar): Partial<Record<Measurement, string>> {
  if (!details) return {};
  const { gaia, parallax, parallaxError, ruwe, temperature, variable } =
    details;
  return {
    gaia,
    brightness: `magnitude ${magnitude.toFixed(1)}`,
    temperature:
      temperature === undefined
        ? undefined
        : `${temperature.toLocaleString("en-US")} K`,
    parallax:
      parallax === undefined || parallaxError === undefined
        ? undefined
        : `${parallax.toFixed(3)} ± ${parallaxError.toFixed(3)} mas`,
    fit:
      ruwe === undefined
        ? undefined
        : `${ruwe > POOR_FIT ? "poor" : "good"} (RUWE ${ruwe.toFixed(2)})`,
    variable: variable && (VARIABLES[variable]?.name ?? variable),
  };
}

/** Where to look a star up by its Gaia number: SIMBAD, and Gaia's own entry in VizieR. */
export function lookUp(gaia: string) {
  return {
    simbad: `https://simbad.cds.unistra.fr/simbad/sim-id?Ident=${encodeURIComponent(`Gaia DR3 ${gaia}`)}`,
    vizier: `https://vizier.cds.unistra.fr/viz-bin/VizieR-5?-source=I/355/gaiadr3&Source=${gaia}`,
  };
}
