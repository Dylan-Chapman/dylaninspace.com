/**
 * Where a photograph is in the sky, worked out from its plate solve, and
 * the lines the observation log shows for it.
 */
import { MOON_WIDTH } from "@/utils/moon";
import { bestSeen } from "@/utils/sky/best-seen";
import {
  constellationAt,
  constellationNames,
} from "@/utils/sky/constellations";
import { howToFind } from "@/utils/sky/finding";
import type { Landmark } from "@/utils/sky/landmarks";
import { pixelToSky, type PlateSolve } from "@/utils/stars";

export interface SkyPosition {
  /** The photograph's middle, by right ascension and declination in degrees. */
  center: { ra: number; dec: number };
  /** How much sky the photograph spans across and down, in degrees. */
  width: number;
  height: number;
  /** How much sky one pixel spans, in arcseconds. */
  pixelScale: number;
  /**
   * The abbreviations of the constellations the photograph shows, such as
   * "Mon", the one it shows most of first.
   */
  constellations: string[];
  /**
   * When and where to look for the photograph from the site's latitude,
   * such as "February evenings, high in the south".
   */
  seen?: string;
  /** How to find the photograph by eye, and the landmark that starts from. */
  finding?: { from: Landmark; text: string };
}

// How many points along each side of the photograph are looked up to find
// which constellations it shows. A constellation the photograph shows only a
// sliver of, narrower than the gap between points, can be missed.
const SAMPLES = 21;

/**
 * Where a photograph `width` by `height` pixels is in the sky, and how to
 * find it from `latitude`.
 */
export function skyPosition(
  solve: PlateSolve,
  width: number,
  height: number,
  latitude: number,
): SkyPosition {
  const [ra, dec] = pixelToSky(solve, width / 2, height / 2);
  const { CD1_1, CD1_2, CD2_1, CD2_2 } = solve;

  const shown = new Map<string, number>();
  for (let i = 0; i < SAMPLES; i++)
    for (let j = 0; j < SAMPLES; j++) {
      const point = pixelToSky(
        solve,
        (width * i) / (SAMPLES - 1),
        (height * j) / (SAMPLES - 1),
      );
      const constellation = constellationAt(...point);
      shown.set(constellation, (shown.get(constellation) ?? 0) + 1);
    }
  const constellations = [...shown.keys()].sort(
    (a, b) => shown.get(b)! - shown.get(a)!,
  );

  return {
    center: { ra, dec },
    width: width * Math.hypot(CD1_1, CD2_1),
    height: height * Math.hypot(CD1_2, CD2_2),
    pixelScale: Math.sqrt(Math.abs(CD1_1 * CD2_2 - CD1_2 * CD2_1)) * 3600,
    constellations,
    seen: bestSeen(ra, dec, latitude),
    finding: howToFind([ra, dec], latitude),
  };
}

/**
 * A right ascension in degrees, written in hours, minutes and seconds:
 * "6h 31m 42s".
 */
export function formatRightAscension(degrees: number) {
  const total = Math.round((degrees / 15) * 3600);
  const hours = Math.floor(total / 3600) % 24;
  const minutes = Math.floor(total / 60) % 60;
  const seconds = total % 60;
  return `${hours}h ${pad(minutes)}m ${pad(seconds)}s`;
}

/**
 * A declination in degrees, written in degrees, arcminutes and arcseconds:
 * "+5° 00′ 06″".
 */
export function formatDeclination(degrees: number) {
  const total = Math.round(Math.abs(degrees) * 3600);
  const sign = total === 0 ? "" : degrees < 0 ? "−" : "+";
  const whole = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const seconds = total % 60;
  return `${sign}${whole}° ${pad(minutes)}′ ${pad(seconds)}″`;
}

const pad = (value: number) => String(value).padStart(2, "0");

const counts = [
  "",
  "",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
];
const fractions = [
  "",
  "",
  "half",
  "a third",
  "a quarter",
  "a fifth",
  "a sixth",
  "a seventh",
  "an eighth",
  "a ninth",
  "a tenth",
];

/**
 * How much sky a photograph spans, across by down, then how its longer side
 * compares with the full moon in our sky: "1.6° × 1.2°, about as wide in our
 * sky as three full moons". It says "in our sky" so that it reads as how
 * large the photograph looks, not how large what it shows is.
 * Fields under a degree are given in arcminutes.
 */
export function describeField(width: number, height: number) {
  const longest = Math.max(width, height);
  const angle =
    longest >= 1
      ? (degrees: number) =>
          `${degrees >= 10 ? Math.round(degrees) : degrees.toFixed(1)}°`
      : (degrees: number) => `${Math.round(degrees * 60)}′`;

  const moons = longest / MOON_WIDTH;
  let comparison: string;
  if (moons >= 1.5) {
    const count = Math.round(moons);
    comparison = `about as wide in our sky as ${counts[count] ?? count} full moons`;
  } else if (moons >= 0.75) {
    comparison = "about as wide in our sky as the full moon";
  } else {
    const fraction = fractions[Math.round(1 / moons)];
    comparison = fraction
      ? `about ${fraction} as wide in our sky as the full moon`
      : "less than a tenth as wide in our sky as the full moon";
  }
  return `${angle(width)} × ${angle(height)}, ${comparison}`;
}

/**
 * The constellations a photograph shows, from their abbreviations, the one
 * it shows most of first: "Monoceros", "Monoceros and part of Orion".
 */
export function describeConstellations(abbreviations: string[]) {
  const [main, ...others] = abbreviations.map(
    (abbreviation) => constellationNames[abbreviation],
  );
  if (others.length === 0) return main;
  const list = new Intl.ListFormat("en-US").format(others);
  return `${main} and ${others.length === 1 ? "part" : "parts"} of ${list}`;
}

// Joins words with no-break spaces, so a narrow screen breaks the line
// between the two coordinates rather than inside one.
const unbroken = (text: string) => text.replaceAll(" ", " ");

/**
 * The lines that say where a photograph is in the sky, for anyone who wants
 * to find it by eye.
 */
export function skyPositionDetails({
  width,
  height,
  constellations,
  seen,
  finding,
}: SkyPosition) {
  return [
    {
      label: constellations.length === 1 ? "Constellation" : "Constellations",
      value: describeConstellations(constellations),
    },
    ...(seen ? [{ label: "Best seen", value: seen }] : []),
    ...(finding ? [{ label: "Finding it", value: finding.text }] : []),
    { label: "Field", value: describeField(width, height) },
  ];
}

/**
 * The lines the observation log shows from a photograph's plate solve: the
 * numbers a photographer would use to aim a telescope at it or compare
 * equipment.
 */
export function plateSolveDetails({ center, pixelScale }: SkyPosition) {
  return [
    {
      label: "Center",
      value: `${unbroken(`RA ${formatRightAscension(center.ra)}`)}, ${unbroken(`Dec ${formatDeclination(center.dec)}`)}`,
    },
    { label: "Pixel scale", value: `${pixelScale.toFixed(2)}″ per pixel` },
  ];
}
