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

// The catalog's positions are for the year 2000 and Gaia's for 2016, so a
// star can have moved a little between them.
const FIRST_WITHIN = 3;
// The catalog's magnitudes are mostly visual, which differ from Gaia's for
// red stars.
const MAGNITUDES_WITHIN = 1.5;

/**
 * The pair's stars among Gaia's. The second is missing when Gaia saw the two
 * as one star or didn't see it at all.
 */
export function findPair(
  { _RAJ2000: ra, _DEJ2000: dec, pa2, sep2, mag1, mag2 }: PairRow,
  stars: FetchedStar[],
  solve: PlateSolve,
): { first: FetchedStar; second?: FetchedStar } | undefined {
  if (ra == null || dec == null || mag1 == null) return;
  const arcsecond = 1 / (degreesPerPixel(solve) * 3600);
  const near = (
    x: number,
    y: number,
    arcseconds: number,
    magnitude: number | null,
  ) =>
    stars
      .filter(
        (star) =>
          Math.abs(star.x - x) <= arcseconds * arcsecond &&
          Math.hypot(star.x - x, star.y - y) <= arcseconds * arcsecond &&
          (magnitude == null ||
            Math.abs(star.magnitude - magnitude) <= MAGNITUDES_WITHIN),
      )
      .sort(
        (a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y),
      );

  const firsts = near(...skyToPixel(solve, ra, dec), FIRST_WITHIN, mag1);
  if (pa2 != null && sep2 != null) {
    // The two are measured from each other, so the second is looked for from
    // where Gaia has the first.
    const within = Math.min(Math.max(0.7, 0.1 * sep2), sep2 / 2);
    for (const first of firsts) {
      const [ra1, dec1] = pixelToSky(solve, first.x, first.y);
      const angle = (pa2 * Math.PI) / 180;
      const north = (sep2 / 3600) * Math.cos(angle);
      const east = (sep2 / 3600) * Math.sin(angle);
      const [second] = near(
        ...skyToPixel(
          solve,
          ra1 + east / Math.cos((dec1 * Math.PI) / 180),
          dec1 + north,
        ),
        within,
        mag2,
      ).filter((star) => star !== first);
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
// How far apart two parallaxes can be, as a share of the larger, before the
// stars' panels would give distances that plainly disagree.
const ALIKE = 0.1;

/**
 * Whether two stars belong together, rather than only lining up as seen from
 * Earth: the catalog's notes say so, or Gaia puts them at the same distance.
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

  const { parallax: one = 0, parallaxError: oneError = 0 } = first.details;
  const { parallax: two = 0, parallaxError: twoError = 0 } = second.details;
  const close = sep2 != null && sep2 <= CLOSE;
  const difference = Math.abs(one - two);
  const larger = Math.max(one, two);
  const withinErrors =
    difference <= (close ? 6 : 3) * Math.hypot(oneError, twoError);
  const alike = difference <= ALIKE * larger;
  // Arcseconds divided by a parallax in arcseconds give the distance apart in
  // times the Earth's distance from the Sun.
  const near = sep2 != null && sep2 / (larger / 1000) <= WIDEST;
  return noted ? withinErrors || alike : withinErrors && alike && near;
}
