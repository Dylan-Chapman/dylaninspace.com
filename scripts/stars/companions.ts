/** Finding which stars are companions, from the pairs in the Washington Double Star Catalog. */
import {
  degreesPerPixel,
  pixelToSky,
  skyToPixel,
  type Companion,
  type PlateSolve,
} from "../../src/utils/stars.ts";
import { isSayable } from "../../src/utils/star-names.ts";
import {
  fitsPoorly,
  MEASURED_WELL,
  parallaxStrength,
} from "../../src/utils/stellar-distance.ts";
import { askVizier } from "../shared/archive.ts";
import { rounded, type FetchedStar } from "./build-stars.ts";
import type { SkyPatch } from "./sky-patch.ts";

/** A pair of stars in the catalog, with how far apart they are in arcseconds. */
export type PairRow = {
  _RAJ2000: number | null;
  _DEJ2000: number | null;
  /** The direction from the first star to the second, in degrees east of north. */
  pa2: number | null;
  sep2: number | null;
  mag1: number | null;
  mag2: number | null;
  Notes: string | null;
};

function pairQuery({
  centerRa,
  centerDec,
  radius,
}: Pick<SkyPatch, "centerRa" | "centerDec" | "radius">) {
  return [
    "-source=B/wds/wds",
    `-c=${centerRa.toFixed(6)}%20${centerDec < 0 ? "" : "%2B"}${centerDec.toFixed(6)}`,
    `-c.rd=${(radius + 0.001).toFixed(6)}`,
    "-out=_RAJ2000,_DEJ2000,pa2,sep2,mag1,mag2,Notes",
    "-out.max=unlimited",
  ].join("&");
}

/**
 * Saves the companions of each star that has any in the star's details. The
 * stars are the ones to save, so every companion with a position is a star the
 * reader can go to.
 */
export async function addCompanions(
  stars: FetchedStar[],
  solve: PlateSolve,
  patch: SkyPatch,
  refresh: boolean,
) {
  recordCompanions(
    await askVizier<PairRow>(pairQuery(patch), { refresh }),
    stars,
    solve,
  );
}

/** Saves both stars of each pair that belongs together as the other's companion. */
export function recordCompanions(
  pairs: PairRow[],
  stars: FetchedStar[],
  solve: PlateSolve,
) {
  for (const pair of pairs) {
    const found = findPair(pair, stars, solve);
    if (!found) continue;
    const { first, second } = found;
    if (!isRelated(pair, first, second)) continue;
    addTo(first, second ? companionFrom(second, solve) : {});
    if (second) addTo(second, companionFrom(first, solve));
  }
}

const addTo = ({ details }: FetchedStar, companion: Companion) =>
  void (details.companions ??= []).push(companion);

function companionFrom(star: FetchedStar, solve: PlateSolve): Companion {
  const [ra, dec] = pixelToSky(solve, star.x, star.y);
  return {
    name: spokenName(star),
    at: { ra: rounded(ra, 5)!, dec: rounded(dec, 5)! },
  };
}

const spokenName = ({ details: { alias, simbad } }: FetchedStar) =>
  alias ?? (simbad && isSayable(simbad) ? simbad : undefined);

const ARCSECONDS_PER_DEGREE = 3600;
// How far, in arcseconds, a pair's first star can be from where the catalog
// has it.
const FIRST_WITHIN = 3;
// The catalog's magnitudes are mostly visual, which differ from Gaia's for
// red stars, and some are only rough.
const MAGNITUDES_WITHIN = 2;
// The catalog's note for a magnitude measured in the infrared, where a red
// star is far brighter than Gaia sees it.
const INFRARED = /K/;

// The catalog's positions are for the year 2000 and Gaia's for 2016, and
// nearby stars move noticeably in between.
const YEARS_SINCE_CATALOG = 16;

/** How far a star has moved since the catalog's positions, in arcseconds east and north. */
const movedSinceCatalog = ({ motion }: FetchedStar) =>
  motion
    ? [motion.east, motion.north].map(
        (speed) => (speed / 1000) * YEARS_SINCE_CATALOG,
      )
    : [0, 0];

/** The point of the sky some arcseconds east and north of another. */
const offsetFrom = (
  [ra, dec]: [number, number],
  [east, north]: number[],
): [number, number] => [
  ra + east / ARCSECONDS_PER_DEGREE / Math.cos((dec * Math.PI) / 180),
  dec + north / ARCSECONDS_PER_DEGREE,
];

/**
 * The pair's stars among the image's. The second is missing when Gaia saw the
 * two as one star, or has no distance for it.
 */
export function findPair(
  { _RAJ2000: ra, _DEJ2000: dec, pa2, sep2, mag1, mag2, Notes }: PairRow,
  stars: FetchedStar[],
  solve: PlateSolve,
): { first: FetchedStar; second?: FetchedStar } | undefined {
  if (ra == null || dec == null || mag1 == null) return;
  const arcsecond = 1 / (degreesPerPixel(solve) * ARCSECONDS_PER_DEGREE);
  const nearest = (
    [x, y]: [number, number],
    within: number,
    magnitude: number | null,
    placeOf: (star: FetchedStar) => { x: number; y: number },
  ) =>
    stars
      .filter(
        (star) =>
          magnitude == null ||
          Math.abs(star.magnitude - magnitude) <= MAGNITUDES_WITHIN,
      )
      .map((star) => {
        const place = placeOf(star);
        return { star, away: Math.hypot(place.x - x, place.y - y) };
      })
      .filter(({ away }) => away <= within * arcsecond)
      .sort((one, two) => one.away - two.away)
      .map(({ star }) => star);
  const skyOf = (star: FetchedStar) => pixelToSky(solve, star.x, star.y);
  const whenCataloged = (star: FetchedStar) => {
    const [east, north] = movedSinceCatalog(star);
    const [x, y] = skyToPixel(
      solve,
      ...offsetFrom(skyOf(star), [-east, -north]),
    );
    return { x, y };
  };

  const firsts = nearest(
    skyToPixel(solve, ra, dec),
    FIRST_WITHIN,
    mag1,
    whenCataloged,
  );
  if (pa2 != null && sep2 != null) {
    // The two are measured from each other, so the second is looked for from
    // where Gaia has the first.
    const within = Math.min(Math.max(0.7, 0.1 * sep2), sep2 / 2);
    const angle = (pa2 * Math.PI) / 180;
    const apart = [sep2 * Math.sin(angle), sep2 * Math.cos(angle)];
    for (const first of firsts) {
      const second = nearest(
        skyToPixel(solve, ...offsetFrom(skyOf(first), apart)),
        within,
        INFRARED.test(Notes ?? "") ? null : mag2,
        (star) => star,
      ).find((star) => star !== first);
      if (second) return { first, second };
    }
  }
  return firsts[0] && { first: firsts[0] };
}

// The catalog's notes on whether two stars belong together: an orbit (O, or
// C with a straight-line fit too), or a shared motion or distance (T, V, Z).
const RELATED = /[OCTVZ]/;
// Different motions or distances (S, U, Y), or a pair no one could find again (X).
const UNRELATED = /[SUXY]/;

// Pairs farther apart than this, in times the Earth's distance from the Sun,
// are rarely held together.
const WIDEST = 10_000;
// Two stars this close, in arcseconds, blur each other's measurements more
// than Gaia's uncertainties allow for.
const CLOSE = 4;
// How far apart two stars' distances can be, as a share of the farther one,
// before their panels would plainly disagree.
const ALIKE = 0.1;
// How much mass can hold a pair together, in Suns. It's more than nearly any
// pair has, to allow for motion that a star's own close companion adds.
const HEAVIEST = 10;

/**
 * Whether two stars belong together, rather than only lining up as seen from
 * Earth: the catalog's notes say so, or Gaia puts them at the same distance,
 * and they aren't moving apart.
 */
export function isRelated(
  { Notes, sep2 }: Pick<PairRow, "Notes" | "sep2">,
  first: FetchedStar,
  second?: FetchedStar,
) {
  const notes = Notes ?? "";
  if (UNRELATED.test(notes)) return false;
  const noted = RELATED.test(notes);
  if (!second) return noted;
  if (
    parallaxStrength(first.details) < MEASURED_WELL ||
    parallaxStrength(second.details) < MEASURED_WELL
  )
    return (
      noted &&
      first.nearest <= second.farthest &&
      second.nearest <= first.farthest
    );

  const farther = Math.max(first.distance, second.distance);
  if (Math.abs(first.distance - second.distance) > ALIKE * farther)
    return false;
  if (noted && (fitsPoorly(first.details) || fitsPoorly(second.details)))
    return true;
  if (sep2 == null) return noted;

  const { parallax: one = 0, parallaxError: oneError = 0 } = first.details;
  const { parallax: two = 0, parallaxError: twoError = 0 } = second.details;
  const parallax = Math.max(one, two);
  // Arcseconds divided by a parallax in arcseconds give the distance apart in
  // times the Earth's distance from the Sun.
  const apart = sep2 / (parallax / 1000);
  if (isPartingFast(first, second, parallax, apart)) return false;
  if (noted) return true;
  const allowed = (sep2 <= CLOSE ? 6 : 3) * Math.hypot(oneError, twoError);
  return Math.abs(one - two) <= allowed && apart <= WIDEST;
}

// The speed, in kilometers a second, that crosses a thousandth of an arcsecond
// a year at a parallax of a thousandth of an arcsecond.
const SPEED_ON_SKY = 4.74;
// The speed that escapes the Sun's pull from the Earth's distance, in
// kilometers a second.
const ESCAPE_SPEED = 42.1;

/** Whether two stars move past each other faster than gravity could hold them, beyond what Gaia's uncertainties allow. */
function isPartingFast(
  { motion: one }: FetchedStar,
  { motion: two }: FetchedStar,
  parallax: number,
  apart: number,
) {
  if (!one || !two) return false;
  const drift = Math.hypot(one.east - two.east, one.north - two.north);
  const least = drift - 2 * Math.hypot(one.error, two.error);
  const speed = (SPEED_ON_SKY * least) / parallax;
  return speed > ESCAPE_SPEED * Math.sqrt(HEAVIEST / apart);
}
