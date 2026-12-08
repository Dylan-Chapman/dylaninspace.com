/** Turning the archives' rows into the stars and star details that are saved. */
import {
  skyToPixel,
  type PlateSolve,
  type StarDetails,
} from "../../src/utils/stars.ts";
import type { GaiaRow, SimbadRow } from "./queries.ts";
import { isInside, type SkyPatch } from "./sky-patch.ts";

const LIGHT_YEARS_PER_PARSEC = 3.261563777;

/** A star to save, with its distances in light-years. */
export interface FetchedStar {
  x: number;
  y: number;
  magnitude: number;
  color: number | null;
  distance: number;
  nearest: number;
  farthest: number;
  details: StarDetails;
}

/** The stars on the patch of sky, brightest first, with what SIMBAD lists about them. */
export function buildStars(
  gaia: GaiaRow[],
  simbad: SimbadRow[],
  solve: PlateSolve,
  patch: SkyPatch,
): FetchedStar[] {
  const listed = new Map(
    simbad.map((row) => [row.id.slice("Gaia DR3 ".length), row]),
  );
  return (
    gaia
      .map((row) => starFrom(row, listed.get(row.source_id), solve))
      .filter(
        // Bailer-Jones et al. give each distance with its range, so a star
        // with a distance has a nearest and farthest too.
        (star): star is FetchedStar =>
          isInside(patch, star.x, star.y) &&
          star.magnitude != null &&
          star.distance != null,
      )
      // Stars equally bright are ordered by their Gaia number, so fetching again
      // saves them in the same order.
      .sort(
        (a, b) =>
          a.magnitude - b.magnitude ||
          (BigInt(a.details.gaia) < BigInt(b.details.gaia) ? -1 : 1),
      )
  );
}

/** A star before checking that Gaia measured its brightness and distance. */
type Unchecked = Omit<
  FetchedStar,
  "magnitude" | "distance" | "nearest" | "farthest"
> & {
  magnitude: number | null;
  distance: number | null;
  nearest: number | null;
  farthest: number | null;
};

function starFrom(
  row: GaiaRow,
  simbad: SimbadRow | undefined,
  solve: PlateSolve,
): Unchecked {
  const [x, y] = skyToPixel(solve, row.ra, row.dec);
  const { distance, nearest, farthest, fromParallaxAlone } = distances(row);
  return {
    x,
    y,
    magnitude: row.phot_g_mean_mag,
    color: row.bp_rp,
    distance,
    nearest,
    farthest,
    details: {
      gaia: row.source_id,
      parallax: rounded(row.parallax, 3),
      parallaxError: rounded(row.parallax_error, 3),
      ruwe: rounded(row.ruwe, 2),
      temperature: rounded(row.teff_gspphot, -1),
      temperatureRange: wideRange(
        row.teff_gspphot,
        row.teff_gspphot_lower,
        row.teff_gspphot_upper,
      ),
      ...(hotStarFitApplies(simbad?.sp_type) && {
        hotStarTemperature: rounded(row.teff_esphs, -1),
        hotStarTemperatureRange: hotStarRange(row),
      }),
      variable: row.best_class_name ?? undefined,
      fromParallaxAlone: fromParallaxAlone || undefined,
      ...fromSimbad(simbad),
    },
  };
}

/**
 * A star's distance and the range it probably lies in, in light-years.
 * Bailer-Jones et al.'s distance from the parallax with the star's color and
 * brightness (photogeometric) is closer for most faint stars than the one
 * from the parallax alone (geometric), so it's used where there is one.
 */
export function distances(row: GaiaRow) {
  const photogeometric = row.r_med_photogeo != null;
  return {
    distance: lightYears(photogeometric ? row.r_med_photogeo : row.r_med_geo),
    nearest: lightYears(photogeometric ? row.r_lo_photogeo : row.r_lo_geo),
    farthest: lightYears(photogeometric ? row.r_hi_photogeo : row.r_hi_geo),
    fromParallaxAlone: !photogeometric,
  };
}

function lightYears(parsecs: number | null): number | null {
  return parsecs == null ? null : parsecs * LIGHT_YEARS_PER_PARSEC;
}

const COOLER_THAN_A5 = /^(A[5-9]|[FGKM])/;

/**
 * Whether Gaia's hot-star fit is saved for a star of this spectral type in
 * SIMBAD. The fit also runs on some stars of type A5 or cooler and makes them
 * far too hot: NGC 2244 349, an A9 star near 7,400 K, comes out at 17,380 K.
 * Gaia's own quality flags don't pick those out.
 */
export function hotStarFitApplies(spectralType: string | null | undefined) {
  return !COOLER_THAN_A5.test(spectralType ?? "");
}

function hotStarRange(row: GaiaRow): [number, number] | undefined {
  const { teff_esphs: temperature, teff_esphs_uncertainty: uncertainty } = row;
  if (temperature == null || uncertainty == null) return undefined;
  return wideRange(
    temperature,
    temperature - uncertainty,
    temperature + uncertainty,
  );
}

export function fromSimbad(row: SimbadRow | undefined) {
  if (!row) return {};
  return {
    simbad: simbadName(row.main_id),
    kind: row.otype ?? undefined,
    spectralType: row.sp_type ?? undefined,
    papers: row.nbref || undefined,
  };
}

/**
 * A star's main name in SIMBAD, with single spaces and without the mark
 * SIMBAD puts before some names to say what kind of object it is. "C*", the
 * catalog of carbon stars, isn't one of those marks.
 */
export function simbadName(mainId: string): string {
  return mainId
    .replace(/^(\*|\*\*|V\*|Cl\*|EM\*|NAME) +/, "")
    .replace(/ +/g, " ");
}

/**
 * A measurement rounded to `places` decimal places, or to tens with -1, or
 * nothing if Gaia didn't make it, so it's left out of star-details.json.
 */
export function rounded(
  value: number | null,
  places: number,
): number | undefined {
  if (value == null) return undefined;
  const scale = 10 ** places;
  return Math.round(value * scale) / scale;
}

const WIDE = 0.2;

/**
 * The range a temperature probably lies in, rounded to tens, only if it's
 * wider than a fifth of the temperature: a narrower one doesn't change what
 * the panel says.
 */
export function wideRange(
  temperature: number | null,
  low: number | null,
  high: number | null,
): [number, number] | undefined {
  if (temperature == null || low == null || high == null) return undefined;
  if (high - low <= WIDE * temperature) return undefined;
  return [rounded(low, -1)!, rounded(high, -1)!];
}
