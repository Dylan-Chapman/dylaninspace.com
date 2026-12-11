/** What an image page says about the other objects in its photograph, and where they are on it. */
// Relative paths with the extension, so Node can run them in npm run catalog.
import { simbadPageHref } from "./archive-hosts.ts";
import { countInWords } from "./number-words.ts";
import {
  describeExtent,
  describeRealSize,
  formatLightYears,
  roundRoughly,
  type CatalogObject,
} from "./object-size.ts";
import { skyToPixel, type PlateSolve } from "./stars.ts";

/** Another object in the photograph, as its entry lists it and the catalog describes it. */
export interface OtherObject {
  /** The name SIMBAD knows it by, as the entry gives it, such as `NGC 5474`. */
  simbad: string;
  /** The kind of object, written as a heading would start it, such as `Dwarf galaxy`. */
  type: string;
  catalog: CatalogObject;
}

/** The photographed object, which the others are compared with. */
export interface MainObject {
  /** What to call it in running text, such as "the Pinwheel Galaxy". */
  name: string;
  /** How far away it is, in light-years, if the entry gives it. */
  distance?: number;
}

/** A name as SIMBAD writes it, as a reader would: "NGC  5474" as "NGC 5474". */
export const readableName = (name: string) =>
  name.replace(/^NAME +/, "").replace(/ +/g, " ");

// Thirds of the photograph, from the top-left corner.
const PLACES = [
  ["in the top-left corner", "near the top", "in the top-right corner"],
  ["near the left edge", "near the middle", "near the right edge"],
  [
    "in the bottom-left corner",
    "near the bottom",
    "in the bottom-right corner",
  ],
];

/** Where a point is on a photograph `width` by `height` pixels, in words: "in the top-left corner". */
export function placeOnPhotograph(
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const third = (share: number) =>
    Math.min(2, Math.max(0, Math.floor(share * 3)));
  return PLACES[third(y / height)][third(x / width)];
}

// Distances closer than this ratio count as about the same, since SIMBAD's
// distances to galaxies disagree with one another by about as much.
const ABOUT_AS_FAR = 1.25;
// Distances further apart than this ratio are given as a number of times.
const TIMES = 1.75;

/**
 * How far an object is compared with the photographed one, starting
 * lowercase: "about as far away as the Pinwheel Galaxy", "about four times
 * as far away as the Pinwheel Galaxy". `withoutName` leaves out the
 * photographed object's name, for a list that has already given it.
 */
export function farComparedWith(
  distance: number,
  main: Required<MainObject>,
  withoutName = false,
) {
  const ratio = distance / main.distance;
  const times = (ratio: number) => {
    const count = roundRoughly(Math.round(ratio));
    return count === 2 ? "twice" : `${countInWords(count)} times`;
  };
  const as = withoutName ? "" : ` as ${main.name}`;
  const than = withoutName ? "" : ` than ${main.name}`;
  if (ratio <= ABOUT_AS_FAR && ratio >= 1 / ABOUT_AS_FAR)
    return `about as far away${as}`;
  if (ratio > 1)
    return ratio < TIMES
      ? `farther away${than}`
      : `about ${times(ratio)} as far away${as}`;
  return 1 / ratio < TIMES
    ? `nearer${than}`
    : `about ${times(1 / ratio)} nearer${than}`;
}

/** Whether an object is so much farther or nearer than the photographed one that it only looks close to it. */
const onlyLooksClose = (distance: number, main: Required<MainObject>) => {
  const ratio = distance / main.distance;
  return ratio >= TIMES || ratio <= 1 / TIMES;
};

/** A distance of light-years to two figures, as SIMBAD's distances to galaxies are known: "87 million light-years". */
const twoFigures = (lightYears: number) =>
  formatLightYears(Number(lightYears.toPrecision(2)));

/** The kind of object in running text, with "a" or "an": "a dwarf galaxy". */
export function kindInText(type: string) {
  const kind = type.charAt(0).toLowerCase() + type.slice(1);
  return `${/^[aeiou]/i.test(kind) ? "an" : "a"} ${kind}`;
}

const knownDistance = (main: MainObject): main is Required<MainObject> =>
  main.distance !== undefined;

/**
 * What "In the sky" says about each object after its name: "a dwarf galaxy
 * about as far away as the Pinwheel Galaxy, near the top". Only the first
 * comparison names the photographed object. The photograph is `width` by
 * `height` pixels.
 */
export function aboutInView(
  objects: OtherObject[],
  main: MainObject,
  solve: PlateSolve,
  width: number,
  height: number,
) {
  let named = false;
  return objects.map(({ type, catalog }) => {
    const [x, y] = skyToPixel(solve, catalog.ra, catalog.dec);
    const distance = catalog.distance?.lightYears;
    let far = "";
    if (distance !== undefined && knownDistance(main)) {
      far = ` ${farComparedWith(distance, main, named)}`;
      named = true;
    } else if (distance !== undefined) {
      far = ` ${twoFigures(distance)} away`;
    }
    return `${kindInText(type)}${far}, ${placeOnPhotograph(x, y, width, height)}`;
  });
}

/**
 * An outline around an object on the photograph, in its pixels: the middle,
 * the half-extents along and across its longest extent, and how far that
 * extent is turned clockwise from the photograph's x axis, in degrees. An
 * object with no angle or no extent across gets a circle as wide as its
 * longest extent.
 */
export function outlineOnPhotograph(
  { ra, dec, angle, major, minor }: CatalogObject,
  solve: PlateSolve,
) {
  const [x, y] = skyToPixel(solve, ra, dec);
  const half = major / 2 / 60;
  const along = ((angle ?? 0) * Math.PI) / 180;
  // A point half the longest extent away, toward the angle east of north.
  const [endX, endY] = skyToPixel(
    solve,
    ra + (half * Math.sin(along)) / Math.cos((dec * Math.PI) / 180),
    dec + half * Math.cos(along),
  );
  const rx = Math.hypot(endX - x, endY - y);
  const round = angle === undefined || minor === undefined;
  return {
    x,
    y,
    rx,
    ry: round ? rx : (rx * minor) / major,
    rotation: round ? 0 : (Math.atan2(endY - y, endX - x) * 180) / Math.PI,
  };
}

/** What the 3D view needs to show an object and describe it in the star panel. */
export interface ObjectInView {
  /** The name the entry lists it under, which the 3D view's address gives. */
  simbad: string;
  /** What the panel calls it, such as "NGC 5474". */
  name: string;
  /** The kind of object, as the entry gives it. */
  kind: string;
  /** The panel's sentences about how far away it is. */
  text: string;
  /** The rows under SIMBAD in the panel's details. */
  details: { onSky: string; realSize?: string; distance?: string };
  /** Its page in SIMBAD. */
  href: string;
  outline: ReturnType<typeof outlineOnPhotograph>;
}

/** An object as the 3D view shows it and its panel describes it. */
export function objectInView(
  object: OtherObject,
  main: MainObject,
  solve: PlateSolve,
): ObjectInView {
  const { simbad, type, catalog } = object;
  const { distance } = catalog;
  return {
    simbad,
    name: readableName(simbad),
    kind: type,
    text: distanceText(distance?.lightYears, main),
    details: {
      onSky: describeExtent(catalog),
      ...(distance && {
        realSize: describeRealSize(catalog, distance.lightYears),
        distance: `${twoFigures(distance.lightYears)}, the middle of ${countInWords(distance.measurements)} ${distance.measurements === 1 ? "measurement" : "measurements"}`,
      }),
    },
    href: simbadPageHref(simbad),
    outline: outlineOnPhotograph(catalog, solve),
  };
}

/**
 * How far away an object is, compared with the photographed one when the
 * entry gives that one's distance: "About four times as far away as the
 * Pinwheel Galaxy: 87 million light-years. It only looks close to it from
 * here."
 */
export function distanceText(distance: number | undefined, main: MainObject) {
  if (distance === undefined) return "SIMBAD lists no distance for it.";
  if (!knownDistance(main)) return `About ${twoFigures(distance)} away.`;
  const compared = farComparedWith(distance, main);
  const sentence = `${compared.charAt(0).toUpperCase()}${compared.slice(1)}: ${twoFigures(distance)}.`;
  return onlyLooksClose(distance, main)
    ? `${sentence} It only looks close to it from here.`
    : sentence;
}
