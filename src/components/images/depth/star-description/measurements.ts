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
    ["fit", "Fit to one star"],
    ["variable", "Varies like"],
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
    brightness: `magnitude ${magnitude.toFixed(1)}`,
    temperature: temperatureInWords(details),
    parallax:
      parallax === undefined || parallaxError === undefined
        ? undefined
        : `${parallax.toFixed(3)} ± ${parallaxError.toFixed(3)} mas`,
    fit:
      ruwe === undefined
        ? undefined
        : `${fitsPoorly(details) ? "poor" : "good"} (RUWE ${ruwe.toFixed(2)})`,
    variable: variable && variesLike(variable),
    simbad:
      simbad?.replace(/^Gaia DR\d /, "") === gaia || simbad === nameOf(details)
        ? undefined
        : simbad,
    spectralType,
    papers:
      papers === undefined
        ? undefined
        : `${papers.toLocaleString("en-US")} ${papers === 1 ? "paper" : "papers"}`,
  };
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
  if ("range" in temperature) {
    const [low, high] = temperature.range;
    return `${kelvin(low)}–${kelvin(high)} K`;
  }
  return `${kelvin(temperature.kelvin)} K`;
}

/**
 * Where to look a star up, by source: Gaia's entry for it in VizieR, and
 * SIMBAD's entry for a star SIMBAD lists.
 */
export function lookUp({ gaia, simbad }: StarDetails) {
  return {
    gaia: vizierPageHref(`-source=I/355/gaiadr3&Source=${gaia}`),
    simbad: simbad && simbadPageHref(`Gaia DR3 ${gaia}`),
  };
}
