import { describe, expect, it } from "vitest";
import { colorExcess, isLikelyQuasar, isLikelyStar } from "./likely-stars.ts";
import type { GaiaRow } from "./queries.ts";

/** A source in front of the Pinwheel Galaxy, with Gaia's measurements of it. */
function source(values: Partial<GaiaRow>): GaiaRow {
  return {
    source_id: "1609041503820835840",
    ra: 210.8,
    dec: 54.35,
    phot_g_mean_mag: 12.997813,
    bp_rp: 0.6661234,
    phot_bp_rp_excess_factor: 1.1886878,
    parallax: 1.01487,
    parallax_error: 0.013056,
    pm: null,
    pmra: null,
    pmdec: null,
    pmra_error: null,
    pmdec_error: null,
    visibility_periods_used: null,
    ipd_frac_multi_peak: null,
    num_selected_g_fov: null,
    trimmed_range_mag_g_fov: null,
    std_dev_over_rms_err_mag_g_fov: null,
    iqr_mag_g_fov: null,
    ruwe: 1,
    teff_gspphot: null,
    teff_gspphot_lower: null,
    teff_gspphot_upper: null,
    r_med_geo: 3200,
    r_lo_geo: 3100,
    r_hi_geo: 3300,
    r_med_photogeo: null,
    r_lo_photogeo: null,
    r_hi_photogeo: null,
    best_class_name: null,
    classprob_dsc_combmod_quasar: null,
    teff_esphs: null,
    teff_esphs_uncertainty: null,
    ...values,
  };
}

const star = source({});

// Gaia DR3 1609274016169127552, 4 arcminutes from the Pinwheel's center.
const knot = source({
  phot_g_mean_mag: 20.30997,
  bp_rp: 0.08730507,
  phot_bp_rp_excess_factor: 6.230621,
  parallax: -0.46282,
  parallax_error: 0.906105,
});

// Gaia DR3 1609275631076694016, in the Pinwheel's disk.
const negativeParallax = source({
  phot_g_mean_mag: 20.09261,
  bp_rp: 0.52438736,
  phot_bp_rp_excess_factor: 2.4952548,
  parallax: -2.267638,
  parallax_error: 0.624814,
});

// Gaia DR3 1609232818842914688, a star 25 arcminutes from the Pinwheel.
const measuredWithOddColor = source({
  phot_g_mean_mag: 16.890406,
  bp_rp: 1.7333488,
  phot_bp_rp_excess_factor: 2.2754676,
  parallax: 1.698615,
  parallax_error: 0.071606,
});

// Gaia DR3 1609253228529315456, a star 15 arcminutes from the Pinwheel whose
// measurements don't fit a single star (RUWE 32.8).
const brightDouble = source({
  phot_g_mean_mag: 14.517212,
  bp_rp: 1.0044374,
  phot_bp_rp_excess_factor: 1.755855,
  parallax: 0.762579,
  parallax_error: 0.382931,
});

describe("colorExcess", () => {
  it("is near zero for a point of light", () => {
    expect(Math.abs(colorExcess(star)!)).toBeLessThan(1);
  });

  it("is large for a knot of a galaxy", () => {
    expect(colorExcess(knot)).toBeCloseTo(58.4, 1);
  });

  it("can't be worked out without the source's color", () => {
    expect(colorExcess(source({ bp_rp: null }))).toBeNull();
  });
});

describe("isLikelyStar", () => {
  const inFront = { inFrontOfAGalaxy: true };
  const elsewhere = { inFrontOfAGalaxy: false };

  it("keeps a star measured well", () => {
    expect(isLikelyStar(star, inFront)).toBe(true);
    expect(isLikelyStar(star, elsewhere)).toBe(true);
  });

  it("leaves out a parallax well below zero, wherever it is", () => {
    expect(isLikelyStar(negativeParallax, inFront)).toBe(false);
    expect(isLikelyStar(negativeParallax, elsewhere)).toBe(false);
  });

  it("keeps a parallax a little below zero", () => {
    expect(
      isLikelyStar(source({ parallax: -0.2, parallax_error: 0.1 }), elsewhere),
    ).toBe(true);
  });

  it("leaves out a spread-out source in front of a galaxy", () => {
    expect(isLikelyStar(knot, inFront)).toBe(false);
  });

  it("keeps a spread-out source elsewhere", () => {
    expect(isLikelyStar(knot, elsewhere)).toBe(true);
  });

  it("keeps a spread-out source whose parallax is measured well", () => {
    expect(isLikelyStar(measuredWithOddColor, inFront)).toBe(true);
  });

  it("keeps a source brighter than any piece of a galaxy, however spread out it looks", () => {
    expect(colorExcess(brightDouble)).toBeGreaterThan(10);
    expect(isLikelyStar(brightDouble, inFront)).toBe(true);
  });

  it("keeps a source whose color Gaia didn't measure", () => {
    expect(isLikelyStar(source({ ...knot, bp_rp: null }), inFront)).toBe(true);
  });
});

describe("whether a source is probably a quasar", () => {
  const behindOurs = { inFrontOfAGalaxy: false };
  const behindAnother = { inFrontOfAGalaxy: true };
  // Gaia DR3 1513172228840108672, SDSS J135905.17+534759.7 in SIMBAD.
  const quasar = source({
    parallax: -0.01,
    parallax_error: 0.154,
    pmra: 0.1,
    pmra_error: 0.15,
    pmdec: 0.1,
    pmdec_error: 0.15,
    best_class_name: "AGN",
    classprob_dsc_combmod_quasar: 0.99,
  });

  it("says yes when Gaia's label and its chance agree", () => {
    expect(isLikelyQuasar(quasar, behindOurs)).toBe(true);
    const lessSure = { ...quasar, classprob_dsc_combmod_quasar: 0.86 };
    expect(isLikelyQuasar(lessSure, behindOurs)).toBe(true);
  });

  it("isn't sure from the label alone, which our galaxy's own stars can get", () => {
    const labeled = { ...quasar, classprob_dsc_combmod_quasar: 0 };
    expect(isLikelyQuasar(labeled, behindOurs)).toBe(false);
    expect(isLikelyQuasar(labeled, behindAnother)).toBe(false);
  });

  it("takes a high chance alone only in front of another galaxy", () => {
    const unlabeled = { ...quasar, best_class_name: null };
    expect(isLikelyQuasar(unlabeled, behindAnother)).toBe(true);
    expect(isLikelyQuasar(unlabeled, behindOurs)).toBe(false);
  });

  it("says no when the parallax or the motion shows it's near", () => {
    const near = { ...quasar, parallax: 0.6 };
    const moving = { ...quasar, pmdec: 2 };
    expect(isLikelyQuasar(near, behindAnother)).toBe(false);
    expect(isLikelyQuasar(moving, behindAnother)).toBe(false);
  });
});
