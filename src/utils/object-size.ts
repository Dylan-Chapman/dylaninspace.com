/** How large a photographed object is, from the angle a catalog gives it on the sky and its distance. */
import { angleWriter } from "./angles.ts";
import { simbadPageHref, vizierPageHref } from "./archive-hosts.ts";
import { countInWords } from "./number-words.ts";

/**
 * An object's size on the sky as a catalog gives it, which `npm run catalog`
 * saves in an image's folder, with what the page needs to link to the
 * catalog's record of the object, where the size is listed.
 */
export type CatalogSize = {
  /** Its longest extent on the sky, in arcminutes. */
  major: number;
  /** Its extent across that, in arcminutes, when the catalog gives one. */
  minor?: number;
  /** The paper that measured it, as its bibcode in the NASA Astrophysics Data System. */
  bibcode: string;
  /**
   * The object's number in the Sharpless catalog, such as 275 for Sh2-275,
   * when it has one. The page adds that name to the object's other names.
   */
  sharpless?: number;
} & (
  | {
      catalog: "simbad";
      /** SIMBAD's main name for the object, such as "M 101". */
      object: string;
    }
  | {
      /** For a cloud of glowing hydrogen SIMBAD lists no size for, its widest extent. */
      catalog: "sharpless";
      sharpless: number;
    }
);

/**
 * What `npm run catalog` saves about each object: its size, where SIMBAD
 * puts it on the sky, in degrees, the angle of its longest extent east of
 * north when SIMBAD lists one, and the middle of the distances SIMBAD lists
 * for it, in light-years, with how many there are.
 */
export type CatalogObject = CatalogSize & {
  wikipedia?: string;
  ra: number;
  dec: number;
  angle?: number;
  distance?: { lightYears: number; measurements: number };
};

/** What an image's catalog.json holds: each object it lists, under the name SIMBAD knows it by. */
export type Catalog = Record<string, CatalogObject>;

/** Sharpless's 1959 catalog of clouds of glowing hydrogen. */
export const SHARPLESS_BIBCODE = "1959ApJS....4..257S";

/** How many light-years an angle on the sky spans at a distance in light-years. */
export function lightYearsAcross(arcminutes: number, distance: number) {
  const radians = (arcminutes / 60) * (Math.PI / 180);
  return 2 * distance * Math.tan(radians / 2);
}

/**
 * A number rounded to one figure, since a catalog's size is itself rough:
 * 93 to 90. A number starting with 1 keeps a second figure, since rounding
 * 134 to 100 would be a quarter off.
 */
export function roundRoughly(value: number) {
  const figures = value.toExponential().startsWith("1") ? 2 : 1;
  return Number(value.toPrecision(figures));
}

/** A count of light-years in running text: "one light-year", "4,600 light-years", "21 million light-years". */
export function formatLightYears(value: number) {
  const unit = value === 1 ? "light-year" : "light-years";
  if (value >= 1e6) {
    const millions = value / 1e6;
    const count =
      millions === 1
        ? "a"
        : millions.toLocaleString("en-US", { maximumFractionDigits: 1 });
    return `${count} million ${unit}`;
  }
  return `${Number.isInteger(value) ? countInWords(value) : value} ${unit}`;
}

// A catalog that gives a second extent at most this fraction of the first
// describes something long and thin.
const LONG_AND_THIN = 0.5;

/**
 * How large an object is and how far away, for the line under its
 * photograph's field: "About 130,000 light-years across, 21 million
 * light-years away". Something long and thin is measured "from end to end",
 * and an object the catalog gives only its widest extent for, as Sharpless
 * does, "at its widest", since it may be much narrower the other way.
 */
export function describeSize(size: CatalogSize, distance: number) {
  return `${describeRealSize(size, distance)}, ${formatLightYears(distance)} away`;
}

/** How large an object is, without how far away: "About 130,000 light-years across". */
export function describeRealSize(size: CatalogSize, distance: number) {
  const across = roundRoughly(lightYearsAcross(size.major, distance));
  return `About ${formatLightYears(across)} ${measuredHow(size)}`;
}

/** How elongated an object looks on the sky, when its shape stands out. */
export function describeShape({
  major,
  minor,
}: Pick<CatalogSize, "major" | "minor">) {
  if (!minor || major / minor < 3) return;
  const ratio = countInWords(Math.round(major / minor));
  return `It looks about ${ratio} times as long as it is wide.`;
}

function measuredHow({ major, minor }: CatalogSize) {
  if (minor === undefined) return "at its widest";
  return minor <= major * LONG_AND_THIN ? "from end to end" : "across";
}

/**
 * The size on the sky in arcminutes, as the catalog lists it, so a reader
 * can find the same numbers there: "21.88′ by 20.89′". A degree or more also
 * gets its size in degrees: "100′ (about 1.7°)".
 */
export function describeExtent({
  major,
  minor,
}: Pick<CatalogSize, "major" | "minor">) {
  // Some sizes come from SIMBAD with more figures than anyone measured.
  const arcminutes = (size: number) => `${Number(size.toFixed(2))}′`;
  const extent =
    minor === undefined
      ? arcminutes(major)
      : `${arcminutes(major)} by ${arcminutes(minor)}`;
  return major >= 60
    ? `${extent} (about ${angleWriter(major / 60)(major / 60)})`
    : extent;
}

/**
 * Whether the catalog measures an object as larger than the photograph's
 * longest side, as it does a nebula whose faint edges reach past the frame.
 * The photograph's sides are in degrees.
 */
export const isLargerThanThePhotograph = (
  size: CatalogSize,
  width: number,
  height: number,
) => size.major / 60 > Math.max(width, height);

/** A cloud's name in the Sharpless catalog, as the page writes it: Sh2-275. */
export const sharplessName = (number: number) => `Sh2-${number}`;

/**
 * A name as SIMBAD writes it, as a reader would: "NGC  5474" as "NGC 5474".
 * SIMBAD marks a proper name with "NAME".
 */
export const readableName = (name: string) =>
  name.replace(/^NAME +/, "").replace(/ +/g, " ");

/** The name the catalog lists the object under, which its record of the object shows: "M 101", "Sh2-275". */
export const catalogName = (size: CatalogSize) =>
  size.catalog === "simbad"
    ? readableName(size.object)
    : sharplessName(size.sharpless);

/**
 * The address of the catalog's record of the object, which lists its size:
 * its page in SIMBAD, or its row of the Sharpless catalog in VizieR.
 */
export const recordHref = (size: CatalogSize) =>
  size.catalog === "simbad"
    ? simbadPageHref(size.object)
    : vizierPageHref(`-source=VII/20/catalog&Sh2=${size.sharpless}`);

/** Whether a name is a Sharpless cloud's, in any of the ways people write it. */
const namesCloud = (name: string, number: number) =>
  new RegExp(`\\b(Sh\\s*2|Sharpless)\\s*[-–]?\\s*${number}\\b`, "i").test(name);

/**
 * The names to show for an object: the ones its entry gives, then its
 * Sharpless name if it has one and they don't already include it.
 */
export function withSharplessName(names: string[], size?: CatalogSize) {
  const number = size?.sharpless;
  return number === undefined || names.some((name) => namesCloud(name, number))
    ? names
    : [...names, sharplessName(number)];
}
