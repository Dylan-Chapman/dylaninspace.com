/** The rows of the star panel's details, and the links to look the star up. */
import { simbadPageHref, vizierPageHref } from "@/utils/archive-hosts";
import type { StarDetails } from "@/utils/stars";
import type { ChosenStar } from "./chosen-star";
import { fitsPoorly } from "@/utils/stellar-distance";
import { nameOf } from "./simbad";
import { gaiaTemperature, temperatureFromType } from "./temperature";
import { variesLike } from "./variability";

/**
 * The details' rows, by source, as each row's name and label, in order. The
 * kind of star SIMBAD lists it as is in the summary instead.
 */
export const MEASUREMENTS = {
  gaia: [
    ["gaia", "Gaia DR3"],
    ["brightness", "Brightness"],
    ["temperature", "Temperature"],
    ["parallax", "Parallax"],
    ["properMotion", "Across the sky"],
    ["fit", "Fit to one star"],
    ["brightnessRange", "Brightness range"],
    ["variable", "Varies like"],
    ["dr4", "Gaia DR4"],
    ["mass", "Estimated mass"],
  ],
  simbad: [
    ["simbad", "Known as"],
    ["spectralType", "Spectral type"],
    ["papers", "Studied in"],
    // The rows for another object in the photograph, rather than a star.
    ["onSky", "On the sky"],
    ["realSize", "Real size"],
    ["distance", "Distance"],
    ["redshift", "Redshift"],
  ],
} as const;
export type Measurement =
  (typeof MEASUREMENTS)[keyof typeof MEASUREMENTS][number][0];

/**
 * What Gaia measured and SIMBAD lists about a star, written out, leaving out
 * what's missing. A star's main name in SIMBAD is left out if it's a Gaia
 * name with the same number as the Gaia DR3 row, as some Gaia DR2 names
 * are, or if the panel's heading already gives it as SIMBAD writes it.
 * When the heading calls the star by another of its names, or writes its
 * Greek letter in Greek, as in "ξ Per", the main name is still listed as
 * SIMBAD writes it, as in "ksi Per", so it can be searched for there.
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
  return {
    gaia,
    ...(details.solar && {
      dr4: details.solar.dr4,
      mass: details.solar.mass ? massInWords(details.solar.mass) : undefined,
    }),
    brightness: `magnitude ${magnitude.toFixed(1)}`,
    temperature: temperatureInWords(details),
    parallax:
      parallax === undefined || parallaxError === undefined
        ? undefined
        : `${parallax.toFixed(3)} ± ${parallaxError.toFixed(3)} mas`,
    properMotion: details.properMotion
      ? motionInWords(details.properMotion)
      : undefined,
    brightnessRange: details.brightnessRange
      ? `${(details.brightnessRange / 100).toFixed(2)} mag (excluding the brightest 5% and faintest 5% of readings)`
      : undefined,
    fit:
      ruwe === undefined
        ? undefined
        : `${fitsPoorly(details) ? "poor" : "good"} (RUWE ${ruwe.toFixed(2)})`,
    variable: variable && variesLike(variable),
    simbad:
      simbad?.replace(/^Gaia DR\d /, "") === gaia || simbad === nameOf(details)
        ? undefined
        : simbad,
    spectralType: spectralType && describeSpectrum(spectralType),
    papers:
      papers === undefined
        ? undefined
        : `${papers.toLocaleString("en-US")} ${papers === 1 ? "paper" : "papers"}`,
  };
}

function massInWords(mass: number) {
  if (mass === 1) return "about the Sun’s mass";
  return mass < 1
    ? Math.round(mass * 100) + "% of the Sun’s mass"
    : mass + " times the Sun’s mass";
}

function motionInWords(milliarcseconds: number) {
  const rate = Number((milliarcseconds / 1000).toPrecision(2));
  return rate === 1
    ? "about 1 arcsecond a year"
    : "about " + rate + " arcseconds a year";
}

const luminosityClasses: Record<string, string> = {
  I: "supergiant",
  Ia: "supergiant",
  Iab: "supergiant",
  Ib: "supergiant",
  II: "bright giant",
  III: "giant",
  IV: "subgiant",
  V: "main sequence",
};

// Only accept suffixes that leave the luminosity class unambiguous.
const spectralSuffix = /^(?:n{1,2}e?|e|p|\(n\)|(?:n|\(n\))?\(\(f\)\)z?)$/;
const chemicalSuffix = /^(?:Sr|\(Sr\))(?:Si)?$/;

function describeSpectrum(type: string) {
  const match = /^[OBAFGKM]\d(?:\.\d)?(Iab|Ia|Ib|III|II|IV|I|V)(.*)$/.exec(
    type,
  );
  if (!match) return type;
  const [, luminosity, suffix] = match;
  if (suffix && !spectralSuffix.test(suffix) && !chemicalSuffix.test(suffix))
    return type;
  return type + " (" + luminosityClasses[luminosity] + ")";
}

const kelvin = (t: number) => t.toLocaleString("en-US");

function temperatureInWords(details: StarDetails) {
  if (temperatureFromType(details)) return undefined;
  const temperature = gaiaTemperature(details);
  if (!temperature) return undefined;
  if ("either" in temperature) {
    const [cooler, hotter] = temperature.either;
    return `${kelvin(cooler)} K or ${kelvin(hotter)} K (two estimates that disagree)`;
  }
  if (temperature.range) {
    const [low, high] = temperature.range;
    return `${kelvin(low)}–${kelvin(high)} K`;
  }
  return `${kelvin(temperature.kelvin)} K`;
}

/** Use each Gaia release's own number for the star. */
export function lookUp({ gaia, solar, simbad }: StarDetails) {
  return {
    gaia: vizierPageHref(`-source=I/355/gaiadr3&Source=${gaia}`),
    dr4: solar && `https://gaia.aip.de/gaia/viewer/dr4/${solar.dr4}`,
    simbad: simbad && simbadPageHref(`Gaia DR3 ${gaia}`),
  };
}
