/** What an image page says about the other objects in its photograph, and where they are on it. */
import { simbadPageHref } from "./archive-hosts.ts";
import { outlineAround } from "./outline-around.ts";
import { countInWords } from "./number-words.ts";
import {
  lightYearsAcross,
  describeExtent,
  describeShape,
  describeRealSize,
  formatLightYears,
  readableName,
  roundRoughly,
  type CatalogObject,
} from "./object-size.ts";
import { skyToPixel, type PlateSolve } from "./stars.ts";

/** Another object in the photograph, as its entry lists it and the catalog describes it. */
export interface OtherObject {
  /** The name SIMBAD knows it by, as the entry gives it, such as `NGC 5474`. */
  simbad: string;
  /** What running text calls it, such as "the Tadpoles Nebula", when the entry gives a name people know better than its catalog name. */
  name?: string;
  /** The kind of object, written as a heading would start it, such as `Dwarf galaxy`. */
  type: string;
  catalog: CatalogObject;
  /** How far away it is in light-years, when the entry gives it. */
  distance?: number;
  /** The outline the entry traces, when the catalog's size doesn't match what the photograph shows. */
  outline?: TracedOutline;
  /** Whether the 3D view can travel to it alone, at its own distance. */
  "trip-in-3d"?: boolean;
  /** The object whose trip in 3D takes this one in too, by the name SIMBAD knows it by. */
  "trip-in-3d-with"?: string;
}

/** The photographed object, which the others are compared with. */
export interface MainObject {
  /** What to call it in running text, such as "the Pinwheel Galaxy". */
  name: string;
  /** How far away it is, in light-years, if the entry gives it. */
  distance?: number;
  major?: number;
}

type WithDistance = MainObject & { distance: number };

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

// Distances that differ by less than this ratio count as about the same, since
// SIMBAD's distances to galaxies disagree with one another by about as much.
const ABOUT_AS_FAR = 1.25;
// Distances that differ by more than this ratio are given as a number of times.
const TIMES = 1.75;

/** Whether an object is so much farther or nearer than the photographed one that it only looks close to it. */
const onlyLooksClose = (distance: number, main: WithDistance) => {
  const ratio = distance / main.distance;
  return ratio >= TIMES || ratio <= 1 / TIMES;
};

/** A distance of light-years to two figures, as SIMBAD's distances to galaxies are known: "87 million light-years". */
const twoFigures = (lightYears: number) =>
  formatLightYears(Number(lightYears.toPrecision(2)));

const knownDistance = (main: MainObject): main is WithDistance =>
  main.distance !== undefined;

/** How many times as far, in words, for a range of whole numbers: "twice", "four to five times". */
function timesInWords(fewest: number, most: number) {
  if (fewest === most)
    return fewest === 2 ? "twice" : `${countInWords(fewest)} times`;
  return `${countInWords(fewest)} to ${countInWords(most)} times`;
}

/**
 * Which group an object goes in by its distance compared with the
 * photographed one, and how many times as far or as near it is.
 */
function distanceGroup(distance: number, main: WithDistance) {
  const ratio = distance / main.distance;
  const times = (ratio: number) => roundRoughly(Math.round(ratio));
  if (ratio <= ABOUT_AS_FAR && ratio >= 1 / ABOUT_AS_FAR)
    return { group: "as far", times: 1 };
  if (ratio >= TIMES) return { group: "times as far", times: times(ratio) };
  if (ratio <= 1 / TIMES)
    return { group: "times nearer", times: times(1 / ratio) };
  return { group: ratio > 1 ? "farther" : "nearer", times: 1 };
}

/**
 * How far an object, or a group of them, is compared with the photographed
 * one, starting lowercase: "about as far away as the Pinwheel Galaxy",
 * "about four to five times as far away". Without `name`, it leaves out the
 * photographed object's name, for a line that has already given it.
 */
function comparison(
  group: string,
  fewest: number,
  most: number,
  name?: string,
) {
  const times = timesInWords(fewest, most);
  const as = name ? ` as ${name}` : "";
  const than = name ? ` than ${name}` : "";
  return {
    "as far": `about as far away${as}`,
    farther: `farther away${than}`,
    nearer: `nearer${than}`,
    "times as far": `about ${times} as far away${as}`,
    "times nearer": `about ${times} nearer${than}`,
  }[group]!;
}

/** How far an object is compared with the photographed one: "about four times as far away as the Pinwheel Galaxy". */
export function farComparedWith(distance: number, main: WithDistance) {
  const { group, times } = distanceGroup(distance, main);
  return comparison(group, times, times, main.name);
}

/**
 * A group of objects that "In the sky" names together, and how far away they
 * lie, or nothing when SIMBAD doesn't list their distances.
 */
interface ObjectGroup {
  objects: OtherObject[];
  text?: string;
}

/**
 * How far away an object is, in light-years: the entry's distance when it
 * gives one, and otherwise the middle of SIMBAD's.
 */
const distanceOf = (object: OtherObject) =>
  object.distance ?? object.catalog.distance?.lightYears;

// Only the first comparison names the photographed object. When the entry
// doesn't give its distance, each object gives its own.
function groupedByDistance(
  objects: OtherObject[],
  main: MainObject,
): ObjectGroup[] {
  const unknown = objects.filter((object) => distanceOf(object) === undefined);
  const known = objects
    .filter((object) => distanceOf(object) !== undefined)
    .toSorted((a, b) => distanceOf(a)! - distanceOf(b)!);
  const groups: ObjectGroup[] = [];
  if (!knownDistance(main)) {
    for (const object of known)
      groups.push({
        objects: [object],
        text: `${twoFigures(distanceOf(object)!)} away`,
      });
  } else {
    const groupOf = (object: OtherObject) =>
      distanceGroup(distanceOf(object)!, main);
    for (const [group, members] of Map.groupBy(
      known,
      (object) => groupOf(object).group,
    )) {
      const counts = members.map((object) => groupOf(object).times);
      const name = groups.length ? undefined : main.name;
      groups.push({
        objects: members,
        text: comparison(group, Math.min(...counts), Math.max(...counts), name),
      });
    }
  }
  if (unknown.length) groups.push({ objects: unknown });
  return groups;
}

/** Text that starts a sentence, with its first letter as a capital. */
export const capitalized = (text: string) =>
  `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

/** Several names in running text, as "NGC 5474, NGC 5477 and NGC 5485". */
export const listedNames = (names: string[]) =>
  names.length < 3
    ? names.join(" and ")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

/**
 * The other objects grouped by how far away they are compared with the
 * photographed one, nearest first, so that "In the sky" can say in one
 * sentence which are near it and which only look near it: "NGC 5477 and NGC
 * 5474 lie about as far away as the Pinwheel Galaxy; NGC 5485, NGC 5422 and
 * NGC 5473 lie about four to five times as far away."
 */
export function alsoInView(objects: OtherObject[], main: MainObject) {
  const clauses = groupedByDistance(objects, main).map(({ objects, text }) => {
    const names = listedNames(objects.map(nameInText));
    const one = objects.length === 1;
    return text
      ? `${names} ${one ? "lies" : "lie"} ${text}`
      : `SIMBAD doesn’t list how far away ${names} ${one ? "is" : "are"}`;
  });
  const sentence = clauses.join("; ");
  return `${capitalized(sentence)}.`;
}

/**
 * An outline around an object on the photograph, in its pixels: the middle,
 * the half-extents along and across its longest extent, and how far that
 * extent is turned clockwise from the photograph's x axis, in degrees. An
 * object with no angle or no extent across gets a circle as wide as its
 * longest extent.
 */
export function outlineOnPhotograph(
  {
    ra,
    dec,
    angle,
    major,
    minor,
  }: Pick<CatalogObject, "ra" | "dec" | "angle" | "major" | "minor">,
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

/**
 * An outline the entry traces itself, in the photograph's pixels: its middle,
 * its whole width and height, and how many degrees it's turned clockwise.
 */
export interface TracedOutline {
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
}

/** A traced outline in the form `outlineOnPhotograph` gives. */
export const tracedOutline = ({
  x,
  y,
  width,
  height,
  angle,
}: TracedOutline) => ({
  x,
  y,
  rx: width / 2,
  ry: height / 2,
  rotation: angle ?? 0,
});

/** A trip in 3D to one object, or to several that are close together. */
interface ObjectTrip {
  /** The object the trip is listed under, which its address gives. */
  to: string;
  /** How far away it goes, in light-years: with several objects, the middle of their distances. */
  distance: number;
  /** The nearest and farthest of several objects' distances, or nothing for one object. */
  between?: [number, number];
  /** What running text calls each object it goes to. */
  names: string[];
  /** What running text and labels call where it goes. */
  name: string;
  label: string;
  outline: ReturnType<typeof outlineOnPhotograph>;
}

/** What the 3D view needs to show an object and describe it in the star panel. */
export interface ObjectInView {
  wikipedia?: string;
  /** The name the entry lists it under, which the 3D view's address gives. */
  simbad: string;
  /** What the panel calls it, such as "NGC 5474". */
  name: string;
  kind: string;
  /** The panel's sentences about how far away it is. */
  text: string;
  /** The rows under SIMBAD in the panel's details. */
  details: {
    onSky?: string;
    realSize?: string;
    distance?: string;
    redshift?: string;
  };
  /** Its page in SIMBAD, unless it's a place. */
  href?: string;
  outline: ReturnType<typeof outlineOnPhotograph>;
  /** The 3D view's trip to this object, alone or with others near it, when the entry gives it one. */
  trip?: ObjectTrip;
  /**
   * Marks a galaxy or quasar far behind the photographed object, which the
   * entry doesn't list. There can be dozens, so each is named only while it's
   * pointed at or chosen.
   */
  behind?: boolean;
  /** Marks a quasar, a point of light with no size. */
  quasar?: boolean;
  /**
   * Marks a place worth finding that no catalog lists, outlined by hand, such
   * as a pillar in a nebula. It's named in place of `simbad`, and shows only
   * with what's worth finding.
   */
  place?: boolean;
  /** Marks the photographed object itself. */
  photographed?: boolean;
  /** Marks a galaxy or quasar behind that's hidden, which only the dev server shows, so it can be shown again. */
  hidden?: boolean;
}

/** A place worth finding as the viewer's photograph rings it. Its panel says only why it's worth finding. */
export const placeInView = (
  name: string,
  outline: TracedOutline,
): ObjectInView => ({
  simbad: name,
  name,
  kind: "",
  text: "",
  details: {},
  outline: tracedOutline(outline),
  place: true,
});

/** An object as the 3D view shows it and its panel describes it. */
export function objectInView(
  object: OtherObject,
  main: MainObject,
  solve: PlateSolve,
): ObjectInView {
  const { simbad, type, catalog, outline } = object;
  const lightYears = distanceOf(object);
  const label = labelName(nameInText(object));
  const shown = outline
    ? tracedOutline(outline)
    : outlineOnPhotograph(catalog, solve);
  // The details give what SIMBAD lists, so they leave out its distance when
  // the entry gives a different one.
  const measured = object.distance === undefined && catalog.distance;
  return {
    simbad,
    name: label,
    wikipedia: catalog.wikipedia,
    kind: type,
    text: distanceText(lightYears, main, catalog),
    details: {
      onSky: describeExtent(catalog),
      ...(lightYears && {
        realSize: describeRealSize(catalog, lightYears),
      }),
      ...(measured && {
        distance: `${twoFigures(measured.lightYears)}, the middle of ${countInWords(measured.measurements)} ${measured.measurements === 1 ? "measurement" : "measurements"}`,
      }),
    },
    href: simbadPageHref(simbad),
    outline: shown,
    ...(object["trip-in-3d"] &&
      lightYears && {
        trip: {
          to: simbad,
          distance: lightYears,
          names: [nameInText(object)],
          name: nameInText(object),
          label,
          outline: shown,
        },
      }),
  };
}

/**
 * The objects with each trip widened to take in the ones the entry says share
 * it, for objects so close together that the reader would drift from one's
 * trip to the other's.
 */
export function withSharedTrips(
  inView: ObjectInView[],
  listed: OtherObject[],
): ObjectInView[] {
  const sharing = Map.groupBy(
    listed.filter((object) => object["trip-in-3d-with"]),
    (object) => object["trip-in-3d-with"]!,
  );
  const shared = new Map<string, ObjectTrip>();
  for (const [to, others] of sharing) {
    const first = listed.find((object) => object.simbad === to);
    if (!first) continue;
    const objects = [first, ...others];
    const names = objects.map(nameInText);
    const distances = objects.flatMap((object) => distanceOf(object) ?? []);
    const between: [number, number] = [
      Math.min(...distances),
      Math.max(...distances),
    ];
    const trip = {
      to,
      distance: (between[0] + between[1]) / 2,
      between,
      names,
      name: listedNames(names),
      label: listedNames(names.map(labelName)),
      outline: outlineAround(
        objects.flatMap(
          ({ simbad }) =>
            inView.find((object) => object.simbad === simbad)?.outline ?? [],
        ),
      ),
    };
    for (const { simbad } of objects) shared.set(simbad, trip);
  }
  return inView.map((object) => {
    const trip = shared.get(object.simbad);
    return trip ? { ...object, trip } : object;
  });
}

/** What running text calls another object: the entry's name for it, or else its catalog name, such as "NGC 5474". */
export const nameInText = ({
  simbad,
  name,
}: Pick<OtherObject, "simbad" | "name">) => name ?? readableName(simbad);

/** What a label calls an object, from what running text calls it: "Flaming Star Nebula" for "the Flaming Star Nebula". */
export const labelName = (name: string) =>
  capitalized(name.replace(/^the /, ""));

/**
 * The photographed object as the viewer labels it among the others. Its
 * panel gives its own distance, since comparing it with itself says nothing.
 */
export const photographedInView = (
  object: OtherObject,
  solve: PlateSolve,
): ObjectInView => ({
  ...objectInView(object, { name: nameInText(object) }, solve),
  photographed: true,
});

/**
 * How far away an object is, compared with the photographed one when the
 * entry gives that one's distance: "About four times as far away as the
 * Pinwheel Galaxy: 87 million light-years. It only looks close to it from
 * here."
 */
export function distanceText(
  distance: number | undefined,
  main: MainObject,
  size?: Pick<CatalogObject, "major" | "minor">,
) {
  if (distance === undefined) return "SIMBAD lists no distance for it.";
  if (!knownDistance(main)) return `About ${twoFigures(distance)} away.`;
  const compared = farComparedWith(distance, main);
  const sentence = `${capitalized(compared)}: ${twoFigures(distance)}.`;
  if (size && main.major && size.major > 0) {
    const apparent = main.major / size.major;
    const physical =
      lightYearsAcross(main.major, main.distance) /
      lightYearsAcross(size.major, distance);
    if (apparent >= 3 && physical >= 0.8 && physical <= 1.25) {
      return `${sentence} In the photograph, ${main.name} looks about ${countInWords(roundRoughly(apparent))} times as wide, yet the two are roughly the same size from end to end.`;
    }
    if (apparent >= 3 && physical >= 1.8) {
      const times = roundRoughly(Math.round(physical));
      return `${sentence} From end to end, ${main.name} is about ${timesInWords(times, times)} as wide.`;
    }
  }
  const shape = size && describeShape(size);
  if (shape) return `${sentence} ${shape}`;
  return onlyLooksClose(distance, main)
    ? `${sentence} It only looks close to it from here.`
    : sentence;
}
