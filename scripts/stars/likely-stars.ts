/** Leaving out Gaia's sources that are probably not stars of our galaxy. */
import { MEASURED_ROUGHLY } from "../../src/utils/stellar-distance.ts";
import type { GaiaRow } from "./queries.ts";

// A parallax this far below zero is not a real star's measurement thrown off
// by chance. In front of another galaxy it's usually a knot of that galaxy;
// elsewhere the measurement failed, and the source's distance is only a
// guess from a model of our galaxy.
const NEGATIVE_PARALLAX = -3;
// A parallax measured this well shows a source is a star, whatever its color.
const MEASURED_PARALLAX = 5;
// Matched to the Pinwheel Galaxy's field: past this, sources pile up on the
// galaxy, and away from it Gaia classes most of them as galaxies too.
const SPREAD_OUT = 10;
// None of the Pinwheel's pieces are brighter than this. A brighter source
// that looks spread out is usually a double star, whose two blended points
// throw off both its parallax and its color.
const BRIGHTEST_PIECE = 18;

// In front of another galaxy, away from our own galaxy's crowds, a source
// this likely to be a quasar is one, or a bright star of that galaxy, such as
// the Pinwheel's supergiants.
const SURELY_NOT_OURS = 0.9;
// In our own galaxy's crowds Gaia takes some real stars for quasars, so there
// its label for how the source varies has to agree.
const LIKELY_WHEN_LABELED = 0.5;
// A motion this many times its uncertainty shows a source is near enough to
// be a star.
const MEASURED_MOTION = 4;

type Measured = Pick<
  GaiaRow,
  | "phot_g_mean_mag"
  | "bp_rp"
  | "phot_bp_rp_excess_factor"
  | "parallax"
  | "parallax_error"
>;

/**
 * Whether a source is probably a star of our galaxy, from its parallax and,
 * in front of another galaxy, from whether it looks spread out. Crowded and
 * glowing parts of our own galaxy throw off the color of real stars too, so
 * that check is left to photographs of other galaxies, where a spread-out
 * source is most likely a piece of the galaxy or a galaxy farther away.
 */
export function isLikelyStar(
  row: Measured,
  { inFrontOfAGalaxy }: { inFrontOfAGalaxy: boolean },
): boolean {
  const parallaxOverError =
    row.parallax == null || row.parallax_error == null
      ? null
      : row.parallax / row.parallax_error;
  if (parallaxOverError != null && parallaxOverError < NEGATIVE_PARALLAX) {
    return false;
  }
  if (
    !inFrontOfAGalaxy ||
    (parallaxOverError ?? 0) >= MEASURED_PARALLAX ||
    (row.phot_g_mean_mag ?? Infinity) < BRIGHTEST_PIECE
  ) {
    return true;
  }
  return (colorExcess(row) ?? 0) <= SPREAD_OUT;
}

/**
 * Whether a source is probably a quasar or another distant point of light
 * that Gaia measured as a star, with no parallax or motion to show it's near.
 */
export function isLikelyQuasar(
  row: Pick<
    GaiaRow,
    | "best_class_name"
    | "classprob_dsc_combmod_quasar"
    | "parallax"
    | "parallax_error"
    | "pmra"
    | "pmra_error"
    | "pmdec"
    | "pmdec_error"
  >,
  { inFrontOfAGalaxy }: { inFrontOfAGalaxy: boolean },
): boolean {
  const overError = (value: number | null, error: number | null) =>
    value == null || !error ? 0 : value / error;
  if (overError(row.parallax, row.parallax_error) >= MEASURED_ROUGHLY)
    return false;
  const motion = Math.hypot(
    overError(row.pmra, row.pmra_error),
    overError(row.pmdec, row.pmdec_error),
  );
  if (motion >= MEASURED_MOTION) return false;
  const chance = row.classprob_dsc_combmod_quasar ?? 0;
  return (
    (row.best_class_name === "AGN" && chance > LIKELY_WHEN_LABELED) ||
    (inFrontOfAGalaxy && chance > SURELY_NOT_OURS)
  );
}

/**
 * How much more light Gaia's color measurement found than its brightness
 * measurement, in typical scatters for a star this bright. Gaia measures
 * color through a wider window than brightness, so the two agree for a point
 * of light and not for something spread out. This is Riello et al.'s (2021)
 * corrected excess, C*, over its scatter.
 */
export function colorExcess(row: Measured): number | null {
  const { bp_rp: color, phot_bp_rp_excess_factor: excess } = row;
  const magnitude = row.phot_g_mean_mag;
  if (color == null || excess == null || magnitude == null) return null;
  const expected =
    color < 0.5
      ? 1.15436 + 0.033772 * color + 0.032277 * color ** 2
      : color < 4
        ? 1.162004 +
          0.011464 * color +
          0.049255 * color ** 2 -
          0.005879 * color ** 3
        : 1.057572 + 0.140537 * color;
  const scatter = 0.0059898 + 8.817481e-12 * magnitude ** 7.618399;
  return (excess - expected) / scatter;
}
