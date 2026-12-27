/** The galaxies and quasars far behind the photographed object that show in its photograph, as the viewer marks them and its panel describes them. */
import { simbadPageHref } from "./archive-hosts.ts";
import { countInWords } from "./number-words.ts";
import { describeExtent, describeShape, roundRoughly } from "./object-size.ts";
import {
  alsoInView,
  outlineOnPhotograph,
  type MainObject,
  type ObjectInView,
  type OtherObject,
  type QuasarLight,
} from "./other-objects.ts";
import type { PlateSolve } from "./stars.ts";

interface Behind {
  wikipedia?: string;
  /** Its main name in SIMBAD, which its page there is found by. */
  simbad: string;
  /** What to call it, such as "PGC 2489445". */
  name: string;
  ra: number;
  dec: number;
  redshift: number;
  lightTravelYears: number;
  /** Set for one that labels.json lists as hidden. The site leaves it out, and the dev server draws it with a dashed ring. */
  hidden?: boolean;
}

/** A galaxy far behind the photographed object, as `npm run catalog` saves it in behind.json. */
export interface GalaxyBehind extends Behind {
  /** Its extents on the sky in arcminutes, and how far its longest is turned east of north, in degrees. */
  major: number;
  minor?: number;
  angle?: number;
  /** Set when SIMBAD lists no size, so the size is worked out from what SDSS measured. */
  sizeFrom?: "SDSS";
}

/** A quasar far behind the photographed object, a point of light with no size, saved in behind.json with the galaxies. */
export interface QuasarBehind extends Behind {
  quasar: QuasarLight;
}

export type ObjectBehind = GalaxyBehind | QuasarBehind;

export const isQuasar = (object: ObjectBehind): object is QuasarBehind =>
  "quasar" in object;

/** The objects behind that the site shows, leaving out those hidden, which the dev server still has. */
export const shownBehind = <Object extends ObjectBehind>(objects: Object[]) =>
  objects.filter((object) => !object.hidden);

/** The objects behind with those called by the `hidden` names in SIMBAD marked hidden. */
export const markingHidden = <Object extends ObjectBehind>(
  objects: Object[],
  hidden: string[] = [],
) =>
  objects.map((object) =>
    hidden.includes(object.simbad) ? { ...object, hidden: true } : object,
  );

// About as wide as the air blurs a point of light, in arcminutes.
const POINT_OF_LIGHT = 0.05;

/** The outline of a galaxy behind on the photograph, or of the point of light a quasar looks like. */
export const outlineBehind = (object: ObjectBehind, solve: PlateSolve) =>
  outlineOnPhotograph(
    isQuasar(object) ? { ...object, major: POINT_OF_LIGHT } : object,
    solve,
  );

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
 * The quasars behind in a sentence for "In the sky". After the sentence about
 * the galaxies, which says what they're all behind, it only counts them:
 * "There are also 14 quasars, the bright centers of galaxies, seen as they
 * were roughly 4.8 to 11 billion years ago."
 */
function quasarsInWords(
  quasars: QuasarBehind[],
  main: MainObject,
  afterGalaxies: boolean,
) {
  const years = quasars.map((quasar) => quasar.lightTravelYears);
  const span = formatYearRange(Math.min(...years), Math.max(...years));
  const one = quasars.length === 1;
  const start = afterGalaxies
    ? `There ${one ? "is" : "are"} also`
    : `Far behind ${main.name} ${one ? "is" : "are"}`;
  const them = one
    ? "a quasar, the bright center of a galaxy, seen as it was"
    : `${countInWords(quasars.length)} quasars, the bright centers of galaxies, seen as they were`;
  return `${start} ${them} roughly ${span} ago.`;
}

/**
 * What "In the sky" says about the other objects: a sentence about how far
 * away the listed ones are, then one about the galaxies behind and one about
 * the quasars, leaving out those hidden, which the dev server still has.
 */
export function inViewAndBehind(
  objects: OtherObject[],
  behind: ObjectBehind[],
  main: MainObject,
) {
  const shown = shownBehind(behind);
  const quasars = shown.filter(isQuasar);
  const galaxies = shown.filter(
    (object): object is GalaxyBehind => !isQuasar(object),
  );
  return [
    objects.length ? alsoInView(objects, main) : "",
    galaxies.length ? behindInWords(galaxies, main, objects.length > 0) : "",
    quasars.length ? quasarsInWords(quasars, main, galaxies.length > 0) : "",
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

function describeGalaxy(galaxy: GalaxyBehind, main: MainObject) {
  const when = seenAsItWas(galaxy.lightTravelYears, main);
  const shape = describeShape(galaxy);
  if (shape) return `${when} ${shape}`;
  // In the Pinwheel photograph even a typical galaxy behind it looks
  // about forty times smaller. Save the comparison for the smallest ones.
  if (main.major && galaxy.major > 0 && main.major >= 75 * galaxy.major) {
    const across = countInWords(roundRoughly(main.major / galaxy.major));
    return `${when} On the sky, ${main.name} spans about ${across} times the width of this galaxy.`;
  }
  return when;
}

const AGE_OF_THE_UNIVERSE = 13.8e9;
const FRACTIONS: [number, string][] = [
  [1 / 10, "a tenth"],
  [1 / 5, "a fifth"],
  [1 / 4, "a quarter"],
  [1 / 3, "a third"],
  [2 / 5, "two-fifths"],
  [1 / 2, "half"],
  [2 / 3, "two-thirds"],
  [3 / 4, "three-quarters"],
  [9 / 10, "nine-tenths"],
];
// A share this close to a fraction is "about" it.
const ABOUT = 0.02;

/** How old the universe was when light set out `lightTravelYears` ago, against its age now: "less than a third of its present age". */
export function shareOfPresentAge(lightTravelYears: number) {
  const share = 1 - lightTravelYears / AGE_OF_THE_UNIVERSE;
  const about = FRACTIONS.find(([at]) => Math.abs(share - at) <= ABOUT);
  if (about) return `about ${about[1]} of its present age`;
  const under = FRACTIONS.find(([at]) => share < at);
  return under && `less than ${under[1]} of its present age`;
}

function describeQuasar({ lightTravelYears }: QuasarBehind) {
  const share = shareOfPresentAge(lightTravelYears);
  const when = share ? `, when the universe was ${share}` : "";
  return `We see it as it was roughly ${formatYears(lightTravelYears)} ago${when}. Its light comes from the center of a galaxy, where matter falling toward a supermassive black hole can glow brighter than all of the galaxy’s stars combined.`;
}

/** A galaxy or quasar far behind the photographed object, as the viewer marks it and its panel describes it. */
export function behindInView(
  object: ObjectBehind,
  main: MainObject,
  solve: PlateSolve,
): ObjectInView {
  const redshift = String(Number(object.redshift.toPrecision(2)));
  return {
    simbad: object.simbad,
    name: object.name,
    wikipedia: object.wikipedia,
    ...(isQuasar(object)
      ? {
          kind: "Quasar",
          text: describeQuasar(object),
          details: { redshift },
          quasar: object.quasar,
        }
      : {
          kind: "Distant galaxy",
          text: describeGalaxy(object, main),
          details: {
            onSky:
              describeExtent(object) +
              (object.sizeFrom ? `, estimated from ${object.sizeFrom}` : ""),
            redshift,
          },
        }),
    href: simbadPageHref(object.simbad),
    outline: outlineBehind(object, solve),
    behind: true,
    ...(object.hidden && { hidden: true }),
  };
}
