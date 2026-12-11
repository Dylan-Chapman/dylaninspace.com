/** How large a photographed object is, from the angle a catalog gives it on the sky and its distance. */
// Relative paths with the extension, so Node can run them in npm run sizes.
import { angleWriter } from "./angles.ts";
import { countInWords } from "./number-words.ts";

/**
 * An object's size on the sky as a catalog gives it, which `npm run sizes`
 * saves in an image's folder.
 */
export interface CatalogSize {
  /** Its longest extent on the sky, in arcminutes. */
  major: number;
  /** Its extent across that, in arcminutes, when the catalog gives one. */
  minor?: number;
  /**
   * Where the size comes from: SIMBAD, or, for a cloud of glowing hydrogen
   * SIMBAD lists no size for, the Sharpless catalog's widest extent.
   */
  catalog: "simbad" | "sharpless";
  /** The paper that measured it, as its bibcode in the NASA Astrophysics Data System. */
  bibcode: string;
}

/** The sizes saved for an image, each under the name SIMBAD knows its object by. */
export type CatalogSizes = Record<string, CatalogSize>;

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
 * photograph's field: "About 130 light-years across, 4,600 light-years
 * away". Something long and thin is measured "from end to end".
 */
export function describeSize(size: CatalogSize, distance: number) {
  const across = roundRoughly(lightYearsAcross(size.major, distance));
  const longAndThin =
    size.minor !== undefined && size.minor <= size.major * LONG_AND_THIN;
  return `About ${formatLightYears(across)} ${longAndThin ? "from end to end" : "across"}, ${formatLightYears(distance)} away`;
}

/** The size a catalog gives on the sky, as the note on the size line says it: "22′ by 21′", "1.7°". */
export function describeExtent({ major, minor }: CatalogSize) {
  const angle = angleWriter(major / 60);
  return minor === undefined
    ? angle(major / 60)
    : `${angle(major / 60)} by ${angle(minor / 60)}`;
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

/** The address of the paper a size comes from, in the NASA Astrophysics Data System. */
export const paperHref = (size: CatalogSize) =>
  `https://ui.adsabs.harvard.edu/abs/${encodeURIComponent(size.bibcode)}/abstract`;

/** The year the paper a size comes from was published, which its bibcode starts with. */
export const paperYear = (size: CatalogSize) => size.bibcode.slice(0, 4);
