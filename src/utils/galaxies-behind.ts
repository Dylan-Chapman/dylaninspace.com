/** The galaxies far behind the photographed object that show in its photograph, as the viewer marks them and its panel describes them. */
// Relative paths with the extension, so Node can run them in npm run catalog.
import { simbadPageHref } from "./archive-hosts.ts";
import { countInWords } from "./number-words.ts";
import { describeExtent, roundRoughly } from "./object-size.ts";
import {
  outlineOnPhotograph,
  type MainObject,
  type ObjectInView,
} from "./other-objects.ts";
import type { PlateSolve } from "./stars.ts";

/** A galaxy far behind the photographed object, as `npm run catalog` saves it in behind.json. */
export interface GalaxyBehind {
  /** Its main name in SIMBAD, which its page there is found by. */
  simbad: string;
  /** What to call it, such as "PGC 2489445". */
  name: string;
  ra: number;
  dec: number;
  /** Its extents on the sky in arcminutes, and how far its longest is turned east of north, in degrees. */
  major: number;
  minor?: number;
  angle?: number;
  redshift: number;
  /** How long its light has traveled to us, in years. */
  lightTravelYears: number;
}

/** A span of years to two figures, in running text: "960 million years", "3 billion years". */
export function formatYears(years: number) {
  const rounded = Number(years.toPrecision(2));
  const [count, unit] =
    rounded >= 1e9 ? [rounded / 1e9, "billion"] : [rounded / 1e6, "million"];
  return `${count.toLocaleString("en-US", { maximumFractionDigits: 1 })} ${unit} years`;
}

/**
 * How long a galaxy's light has traveled, compared with the photographed
 * object's when the entry gives its distance: "Its light has been on its way
 * to us for about 960 million years, about 40 times as long as light from
 * the Pinwheel Galaxy."
 */
export function lightTravelText(lightTravelYears: number, main: MainObject) {
  const sentence = `Its light has been on its way to us for about ${formatYears(lightTravelYears)}`;
  if (main.distance === undefined) return `${sentence}.`;
  const times = roundRoughly(Math.round(lightTravelYears / main.distance));
  return `${sentence}, about ${countInWords(times)} times as long as light from ${main.name}.`;
}

/** A galaxy far behind the photographed object, as the viewer marks it and its panel describes it. */
export function galaxyBehindInView(
  galaxy: GalaxyBehind,
  main: MainObject,
  solve: PlateSolve,
): ObjectInView {
  return {
    simbad: galaxy.simbad,
    name: galaxy.name,
    kind: "Distant galaxy",
    text: lightTravelText(galaxy.lightTravelYears, main),
    details: {
      onSky: describeExtent(galaxy),
      redshift: String(Number(galaxy.redshift.toPrecision(2))),
    },
    href: simbadPageHref(galaxy.simbad),
    outline: outlineOnPhotograph(galaxy, solve),
    behind: true,
  };
}
