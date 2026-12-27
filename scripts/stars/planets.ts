/** Finding which stars have known planets, or signs of one, in the NASA Exoplanet Archive and Gaia DR4. */
import {
  degreesPerPixel,
  skyToPixel,
  type PlateSolve,
  type StarDetails,
} from "../../src/utils/stars.ts";
import { askArchive, askExoplanetArchive, GAIA } from "../shared/archive.ts";
import type { FetchedStar } from "./build-stars.ts";
import { uniqueMatches } from "./gaia-matches.ts";
import { isSayable } from "../../src/utils/star-names.ts";
import { isIauName } from "./simbad-names.ts";
import type { SkyPatch } from "./sky-patch.ts";

/** A confirmed planet. Its mass is in Earths. */
export type PlanetRow = {
  pl_name: string;
  /** The star's name in Gaia DR3, such as "Gaia DR3 3131777319158581376". */
  gaia_dr3_id: string | null;
  pl_orbper: number | null;
  pl_bmasse: number | null;
  /** Whether the mass is only the most (1) or the least (-1) it can be. */
  pl_bmasselim: number | null;
  /**
   * What the mass is: "Msini" is the least it can be, and "M-R relationship"
   * is only a guess from the planet's size.
   */
  pl_bmassprov: string | null;
};

/** A possible planet that NASA's TESS telescope saw dim its star. */
export type DipRow = {
  ra: number;
  dec: number;
  /** The star's brightness as TESS sees it, in red light. */
  st_tmag: number | null;
};

/** A possible planet that Gaia saw make its star wobble. Its mass is in Suns. */
export type WobbleRow = { dr3_source_id: string; m2: number };

type Circle = Pick<SkyPatch, "centerRa" | "centerDec" | "radius">;

const inCircle = (
  ra: string,
  dec: string,
  { centerRa, centerDec, radius }: Circle,
) => `CONTAINS(
  POINT('ICRS', ${ra}, ${dec}),
  CIRCLE('ICRS', ${centerRa.toFixed(6)}, ${centerDec.toFixed(6)}, ${(radius + 0.01).toFixed(6)})
) = 1`;

const planetQuery = (circle: Circle) =>
  `
SELECT pl_name, gaia_dr3_id, pl_orbper, pl_bmasse, pl_bmasselim, pl_bmassprov
FROM pscomppars
WHERE pl_controv_flag = 0 AND ${inCircle("ra", "dec", circle)}`.trim();

// "PC" is a candidate no one has ruled out or confirmed yet. The archive can't
// search this table by circle, so this asks for a band of the sky across the
// photograph, on its side of the sky.
const dipQuery = ({ centerRa, centerDec, radius }: Circle) =>
  `
SELECT ra, dec, st_tmag
FROM toi
WHERE tfopwg_disp = 'PC'
  AND dec BETWEEN ${(centerDec - radius).toFixed(6)} AND ${(centerDec + radius).toFixed(6)}
  AND COS((ra - ${centerRa.toFixed(6)}) / 57.29578) > 0`.trim();

// Gaia lists a candidate when there's a 1 in 10 chance it's a planet, and many
// of those turn out to be faint stars. These keep the ones that are probably
// planets, even at the heaviest they could be: 13 times Jupiter's mass.
const LIKELY = 0.5;
const HEAVIEST_PLANET = 0.0124; // in Suns

const wobbleQuery = (circle: Circle) =>
  `
SELECT n.dr3_source_id, m.m2
FROM gaiadr4.gaia_exoplanet_candidates AS e
JOIN gaiadr4.gaia_source AS s ON s.source_id = e.source_id
JOIN gaiadr4.nss_masses AS m ON m.source_id = e.source_id
JOIN gaiadr4.dr3_neighbourhood AS n ON n.source_id = e.source_id
WHERE n.probable_match = 'true'
  AND m.exoplanet_candidate_hrd_proba > ${LIKELY}
  AND m.m2 IS NOT NULL AND m.m2_upper < ${HEAVIEST_PLANET}
  AND ${inCircle("s.ra", "s.dec", circle)}`.trim();

/** Saves each star's planets, and signs of a possible one, in the star's details. */
export async function addPlanets(
  stars: FetchedStar[],
  solve: PlateSolve,
  patch: SkyPatch,
  refresh: boolean,
) {
  const planets = await askExoplanetArchive<PlanetRow>(planetQuery(patch), {
    refresh,
  });
  const dips = await askExoplanetArchive<DipRow>(dipQuery(patch), { refresh });
  const wobbles = await askArchive<WobbleRow>(GAIA, wobbleQuery(patch), {
    refresh,
  });
  const matched = await uniqueMatches(
    wobbles.map((row) => row.dr3_source_id),
    (query) => askArchive(GAIA, query, { refresh }),
  );
  recordPlanets(
    planets,
    dips,
    wobbles.filter((row) => matched.has(row.dr3_source_id)),
    stars,
    solve,
  );
}

const JUPITERS_PER_SUN = 1047.6;

export function recordPlanets(
  planets: PlanetRow[],
  dips: DipRow[],
  wobbles: WobbleRow[],
  stars: FetchedStar[],
  solve: PlateSolve,
) {
  const byNumber = new Map(stars.map(({ details }) => [details.gaia, details]));
  for (const row of planets) {
    const star = byNumber.get(row.gaia_dr3_id?.replace("Gaia DR3 ", "") ?? "");
    if (!star) continue;
    (star.planets ??= []).push(planetFrom(row));
    nameAfterPlanet(star, row.pl_name);
  }
  for (const row of dips) {
    const star = starAt(row, stars, solve)?.details;
    if (star && !star.planets)
      star.possiblePlanets = {
        ...star.possiblePlanets,
        dips: (star.possiblePlanets?.dips ?? 0) + 1,
      };
  }
  for (const { dr3_source_id, m2 } of wobbles) {
    const star = byNumber.get(dr3_source_id);
    if (star && !star.planets)
      star.possiblePlanets = {
        ...star.possiblePlanets,
        wobble: Number((m2 * JUPITERS_PER_SUN).toPrecision(2)),
      };
  }
}

/** Calls a star by the name its planets use, unless no one would say it or the star has a name from the IAU. */
function nameAfterPlanet(star: StarDetails, planet: string) {
  // A planet's name adds a letter to its star's, as in KELT-7 b.
  const name = /^(.+) [a-z]$/.exec(planet)?.[1];
  if (!name || !isSayable(name)) return;
  if (star.alias && isIauName(star.alias)) return;
  if (name === star.simbad) delete star.alias;
  else star.alias = name;
}

const planetFrom = ({
  pl_name,
  pl_orbper,
  pl_bmasse,
  pl_bmasselim,
  pl_bmassprov,
}: PlanetRow): NonNullable<StarDetails["planets"]>[number] => ({
  name: pl_name,
  ...(pl_orbper && { period: Number(pl_orbper.toPrecision(3)) }),
  ...(pl_bmasse &&
    pl_bmasselim !== 1 &&
    pl_bmassprov !== "M-R relationship" && {
      mass: Number(pl_bmasse.toPrecision(3)),
      ...((pl_bmasselim === -1 || pl_bmassprov === "Msini") && {
        atLeast: true,
      }),
    }),
});

const WITHIN = 3; // arcseconds
// Gaia's magnitudes run up to about this much fainter than TESS's, for red
// stars.
const MAGNITUDES_WITHIN = 1.5;

/** The star at a place on the sky that's about as bright as TESS found it. */
function starAt(
  { ra, dec, st_tmag }: DipRow,
  stars: FetchedStar[],
  solve: PlateSolve,
) {
  const [x, y] = skyToPixel(solve, ra, dec);
  const away = (star: FetchedStar) => Math.hypot(star.x - x, star.y - y);
  const reach = WITHIN / 3600 / degreesPerPixel(solve);
  return stars
    .filter(
      (star) =>
        away(star) <= reach &&
        (st_tmag === null ||
          Math.abs(star.magnitude - st_tmag) <= MAGNITUDES_WITHIN),
    )
    .sort((a, b) => away(a) - away(b))[0];
}
