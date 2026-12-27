/** Turning the archives' rows into the stars and star details that are saved. */
import {
  skyToPixel,
  type PlateSolve,
  type StarDetails,
} from "../../src/utils/stars.ts";
import { isSayable } from "../../src/utils/star-names.ts";
import { galaxyClassification } from "../../src/utils/stellar-distance.ts";
import { LIGHT_YEARS_PER_PARSEC } from "../shared/units.ts";
import type { AliasRow, GaiaRow, SimbadRow } from "./queries.ts";
import { bestAlias, iauName, simbadName } from "./simbad-names.ts";
import { isInside, type SkyPatch } from "./sky-patch.ts";

/** A star to save, with its distances in light-years. */
export interface FetchedStar {
  x: number;
  y: number;
  magnitude: number;
  color: number | null;
  distance: number;
  nearest: number;
  farthest: number;
  motion?: Motion;
  details: StarDetails;
}

/** How fast a star moves across the sky, in thousandths of an arcsecond a year. */
interface Motion {
  east: number;
  north: number;
  /** The uncertainty along any direction. */
  error: number;
}

/** The stars on the patch of sky, brightest first, with what SIMBAD lists about them. */
export function buildStars(
  gaia: GaiaRow[],
  simbad: SimbadRow[],
  aliases: AliasRow[],
  solve: PlateSolve,
  patch: SkyPatch,
  article?: (...ids: string[]) => string | undefined,
): FetchedStar[] {
  const gaiaNumber = (id: string) => id.slice("Gaia DR3 ".length);
  const listed = new Map(simbad.map((row) => [gaiaNumber(row.id), row]));
  const otherNames = Map.groupBy(aliases, (row) => gaiaNumber(row.gaia_id));
  return (
    gaia
      .map((row) =>
        starFrom(
          row,
          listed.get(row.source_id),
          otherNames.get(row.source_id)?.map((alias) => alias.id) ?? [],
          solve,
          article,
        ),
      )
      .filter(
        (star): star is FetchedStar =>
          isInside(patch, star.x, star.y) &&
          star.magnitude != null &&
          star.distance != null &&
          star.nearest != null &&
          star.farthest != null &&
          galaxyClassification(star.details)?.status !== "confirmed",
      )
      // Stars equally bright are ordered by their Gaia number, so fetching
      // again saves them in the same order.
      .sort(
        (a, b) =>
          a.magnitude - b.magnitude ||
          (BigInt(a.details.gaia) < BigInt(b.details.gaia) ? -1 : 1),
      )
  );
}

// The combined error bounds the uncertainty along any direction of motion,
// even when the two components are correlated.
function motionOf({
  pmra: east,
  pmdec: north,
  pmra_error: eastError,
  pmdec_error: northError,
}: GaiaRow): Motion | undefined {
  if (east == null || north == null || eastError == null || northError == null)
    return undefined;
  return { east, north, error: Math.hypot(eastError, northError) };
}

// Few stars cross the sky faster than this, in thousandths of an arcsecond a
// year. A star SIMBAD already lists as fast can be somewhat slower.
const FAST = 100;
const FAST_WHEN_LISTED = 50;

function properMotion(row: GaiaRow, simbad?: SimbadRow) {
  const {
    pm,
    pmra_error: east,
    pmdec_error: north,
    ruwe,
    visibility_periods_used: periods,
    ipd_frac_multi_peak: multiple,
  } = row;
  if (
    pm == null ||
    pm < (simbad?.otype === "PM*" ? FAST_WHEN_LISTED : FAST) ||
    east == null ||
    north == null ||
    pm < 10 * Math.hypot(east, north) ||
    ruwe == null ||
    ruwe > 1.4 ||
    periods == null ||
    periods < 10 ||
    multiple == null ||
    multiple > 2
  )
    return;
  return Math.round(pm);
}

// Require a spread even among the middle half of the readings, so a few
// unusual observations alone can't suggest a large change.
function brightnessRange(row: GaiaRow) {
  const range = row.trimmed_range_mag_g_fov;
  if (
    !row.best_class_name ||
    row.best_class_name === "AGN" ||
    range == null ||
    range < 0.1 ||
    (row.num_selected_g_fov ?? 0) < 30 ||
    (row.std_dev_over_rms_err_mag_g_fov ?? 0) < 3 ||
    (row.iqr_mag_g_fov ?? 0) < 0.03
  )
    return;
  return Math.round(range * 100);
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
  aliases: string[],
  solve: PlateSolve,
  article?: (...ids: string[]) => string | undefined,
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
    motion: motionOf(row),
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
      properMotion: properMotion(row, simbad),
      brightnessRange: brightnessRange(row),
      variable: row.best_class_name ?? undefined,
      fromParallaxAlone: fromParallaxAlone || undefined,
      ...fromSimbad(simbad, aliases),
      wikipedia: article?.(row.source_id, simbad?.main_id ?? ""),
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

function hotStarRange(row: GaiaRow): StarDetails["hotStarTemperatureRange"] {
  const { teff_esphs: temperature, teff_esphs_uncertainty: uncertainty } = row;
  if (temperature == null) return undefined;
  if (uncertainty == null) return null;
  return wideRange(
    temperature,
    temperature - uncertainty,
    temperature + uncertainty,
  );
}

/**
 * What SIMBAD lists about a star, with the name to call it by when that isn't
 * its main name: its name in the IAU's catalog of star names, if it has one,
 * or else the best of its other names when no one would say its main name.
 */
export function fromSimbad(row: SimbadRow | undefined, aliases: string[] = []) {
  if (!row) return {};
  const simbad = simbadName(row.main_id);
  return {
    simbad,
    alias:
      iauName(aliases) ?? (isSayable(simbad) ? undefined : bestAlias(aliases)),
    kind: row.otype ?? undefined,
    spectralType: row.sp_type ?? undefined,
    papers: row.nbref || undefined,
  };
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
 * wider than a fifth of the temperature. A missing bound is saved as null
 * so the panel can tell it apart from a narrow range.
 */
export function wideRange(
  temperature: number | null,
  low: number | null,
  high: number | null,
): StarDetails["temperatureRange"] {
  if (temperature == null) return undefined;
  if (low == null || high == null) return null;
  if (high - low <= WIDE * temperature) return undefined;
  return [rounded(low, -1)!, rounded(high, -1)!];
}
