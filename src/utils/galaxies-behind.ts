/** The galaxies far behind the photographed object that show in its photograph, as the viewer marks them and its panel describes them. */
import { simbadPageHref } from "./archive-hosts.ts";
import { countInWords } from "./number-words.ts";
import { describeExtent, roundRoughly } from "./object-size.ts";
import {
  alsoInView,
  outlineOnPhotograph,
  type MainObject,
  type ObjectInView,
  type OtherObject,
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
  /** Set when SIMBAD lists no size, so the size is worked out from what SDSS measured. */
  sizeFrom?: "SDSS";
  redshift: number;
  lightTravelYears: number;
  /**
   * Marks a galaxy that the photograph doesn't show clearly after all, as
   * judged in the viewer in the dev server. The site leaves it out.
   */
  hidden?: boolean;
}

/** The galaxies behind that the site shows, leaving out those hidden, which the dev server still has. */
export const shownBehind = <Galaxy extends GalaxyBehind>(galaxies: Galaxy[]) =>
  galaxies.filter((galaxy) => !galaxy.hidden);

/** Where the dev server takes a galaxy behind being hidden or shown again. */
export const HIDING_ROUTE = "/_dev/galaxies-behind/hidden";

/** The galaxies with one of them, called by its main name in SIMBAD, hidden or shown again, or nothing when none is called that. */
export function withHidden(
  galaxies: GalaxyBehind[],
  simbad: string,
  hidden: boolean,
): GalaxyBehind[] | undefined {
  if (!galaxies.some((galaxy) => galaxy.simbad === simbad)) return undefined;
  return galaxies.map((galaxy) => {
    if (galaxy.simbad !== simbad) return galaxy;
    const { hidden: _, ...shown } = galaxy;
    return hidden ? { ...shown, hidden } : shown;
  });
}

/** Newly found galaxies, keeping hidden those that were hidden before, so finding them again keeps the choices made in the viewer. */
export function keepingHidden<Galaxy extends GalaxyBehind>(
  found: Galaxy[],
  before: GalaxyBehind[],
): Galaxy[] {
  const hidden = new Set(
    before.filter((galaxy) => galaxy.hidden).map((galaxy) => galaxy.simbad),
  );
  return found.map((galaxy) =>
    hidden.has(galaxy.simbad) ? { ...galaxy, hidden: true } : galaxy,
  );
}

/** A span of years to two figures, in running text: "960 million years", "3 billion years". */
export function formatYears(years: number) {
  const rounded = Number(years.toPrecision(2));
  const [count, unit] =
    rounded >= 1e9 ? [rounded / 1e9, "billion"] : [rounded / 1e6, "million"];
  return `${count.toLocaleString("en-US", { maximumFractionDigits: 1 })} ${unit} years`;
}

/** A range of years in running text: "82 to 110 million years", "83 million to 1.2 billion years". */
export function formatYearRange(fewest: number, most: number) {
  const [from, to] = [formatYears(fewest), formatYears(most)];
  if (from === to) return to;
  const unit = (text: string) => text.split(" ")[1];
  const start = from.replace(
    unit(from) === unit(to) ? / \S+ years$/ : / years$/,
    "",
  );
  return `${start} to ${to}`;
}

/**
 * The galaxies behind in a sentence for "In the sky", saying how long ago we
 * see them as they were rather than how far away they are: "Far behind the
 * Pinwheel Galaxy are 18 more galaxies, seen as they were roughly 83 million
 * to 1.2 billion years ago." The years are rough because a galaxy's own
 * motion adds to its redshift, and how fast the universe expands is still
 * uncertain. `more` follows a sentence about the other objects.
 */
export function behindInWords(
  galaxies: GalaxyBehind[],
  main: MainObject,
  more = false,
) {
  const years = galaxies.map((galaxy) => galaxy.lightTravelYears);
  const span = formatYearRange(Math.min(...years), Math.max(...years));
  const count = countInWords(galaxies.length);
  const [galaxiesAre, itWas] =
    galaxies.length === 1
      ? [more ? "is one more galaxy" : "is a galaxy", "it was"]
      : [`are ${count}${more ? " more" : ""} galaxies`, "they were"];
  return `Far behind ${main.name} ${galaxiesAre}, seen as ${itWas} roughly ${span} ago.`;
}

/**
 * What "In the sky" says about the other objects: a sentence about how far
 * away the listed ones are, then one about the galaxies behind, leaving out
 * those hidden, which the dev server still has.
 */
export function inViewAndBehind(
  objects: OtherObject[],
  galaxies: GalaxyBehind[],
  main: MainObject,
) {
  const shown = shownBehind(galaxies);
  return [
    objects.length ? alsoInView(objects, main) : "",
    shown.length ? behindInWords(shown, main, objects.length > 0) : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * How long ago we see a galaxy as it was, compared with the photographed
 * object when the entry gives its distance: "We see it as it was roughly
 * 960 million years ago, about 40 times as far into the past as the Pinwheel
 * Galaxy."
 */
export function seenAsItWas(lightTravelYears: number, main: MainObject) {
  const sentence = `We see it as it was roughly ${formatYears(lightTravelYears)} ago`;
  if (main.distance === undefined) return `${sentence}.`;
  const times = roundRoughly(Math.round(lightTravelYears / main.distance));
  return `${sentence}, about ${countInWords(times)} times as far into the past as ${main.name}.`;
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
    text: seenAsItWas(galaxy.lightTravelYears, main),
    details: {
      onSky:
        describeExtent(galaxy) +
        (galaxy.sizeFrom ? `, estimated from ${galaxy.sizeFrom}` : ""),
      redshift: String(Number(galaxy.redshift.toPrecision(2))),
    },
    href: simbadPageHref(galaxy.simbad),
    outline: outlineOnPhotograph(galaxy, solve),
    behind: true,
    ...(galaxy.hidden && { hidden: true }),
  };
}
