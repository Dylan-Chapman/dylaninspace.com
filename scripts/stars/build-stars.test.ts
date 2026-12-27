import { describe, expect, it } from "vitest";
import { pixelToSky, type PlateSolve } from "../../src/utils/stars.ts";
import {
  buildStars,
  distances,
  fromSimbad,
  hotStarFitApplies,
  rounded,
  wideRange,
} from "./build-stars.ts";
import type { AliasRow, GaiaRow, SimbadRow } from "./queries.ts";
import { skyPatch } from "./sky-patch.ts";

// A photograph 1,000 pixels square near the Rosette, at 2 arcseconds a pixel,
// with north up and east to the left.
const solve: PlateSolve = {
  CRPIX1: 500,
  CRPIX2: 500,
  CRVAL1: 97.98,
  CRVAL2: 4.95,
  CD1_1: -2 / 3600,
  CD1_2: 0,
  CD2_1: 0,
  CD2_2: -2 / 3600,
};
const patch = skyPatch(solve, 1000, 1000);

/** A star's row in Gaia's answer, at a pixel on the photograph. */
function gaiaRow(x: number, y: number, values: Partial<GaiaRow> = {}): GaiaRow {
  const [ra, dec] = pixelToSky(solve, x, y);
  return {
    source_id: "3131243815503954304",
    ra,
    dec,
    phot_g_mean_mag: 12.345,
    bp_rp: 0.42,
    phot_bp_rp_excess_factor: 1.18,
    parallax: 0.6734,
    parallax_error: 0.0213,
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
    ruwe: 1.0437,
    teff_gspphot: 9876.5,
    teff_gspphot_lower: 9700,
    teff_gspphot_upper: 10_050,
    r_med_geo: 1500,
    r_lo_geo: 1400,
    r_hi_geo: 1600,
    r_med_photogeo: 1450,
    r_lo_photogeo: 1420,
    r_hi_photogeo: 1490,
    best_class_name: null,
    classprob_dsc_combmod_quasar: null,
    teff_esphs: 17_380,
    teff_esphs_uncertainty: 2100,
    ...values,
  };
}

function simbadRow(gaia: string, values: Partial<SimbadRow> = {}): SimbadRow {
  return {
    id: `Gaia DR3 ${gaia}`,
    main_id: "NGC  2244   349",
    otype: "*",
    sp_type: "A9",
    nbref: 12,
    ...values,
  };
}

describe("buildStars", () => {
  it("leaves NGC 5473 out of the stars in front of the Pinwheel Galaxy", () => {
    const gaia = "1609405678392464256";
    const stars = buildStars(
      [
        gaiaRow(500, 500, {
          source_id: gaia,
          parallax: -0.237,
          parallax_error: 0.266,
        }),
      ],
      [simbadRow(gaia, { main_id: "NGC 5473", otype: "GiG" })],
      [],
      solve,
      patch,
    );
    expect(stars).toEqual([]);
  });

  it("excludes the brightest galaxy in a cluster in the Pinwheel photograph", () => {
    const gaia = "1609299438080449536";
    const stars = buildStars(
      [
        gaiaRow(500, 500, {
          source_id: gaia,
          parallax: 0.991,
          parallax_error: 1.022,
        }),
      ],
      [simbadRow(gaia, { main_id: "SDSS J140309.77+542614.2", otype: "BiC" })],
      [],
      solve,
      patch,
    );
    expect(stars).toEqual([]);
  });

  it("keeps possible galaxies, conflicting measurements and Gaia-only classifications", () => {
    const stars = buildStars(
      [
        gaiaRow(500, 500, { source_id: "1", parallax: null }),
        gaiaRow(510, 500, { source_id: "2" }),
        gaiaRow(520, 500, {
          source_id: "3",
          parallax: null,
          best_class_name: "AGN",
        }),
      ],
      [simbadRow("1", { otype: "G?" }), simbadRow("2", { otype: "QSO" })],
      [],
      solve,
      patch,
    );
    expect(stars.map((star) => star.details.gaia)).toEqual(["1", "2", "3"]);
  });

  it("looks up the article before shortening the name SIMBAD gives the star", () => {
    const [star] = buildStars(
      [gaiaRow(500, 500, { source_id: "3346050969815830784" })],
      [simbadRow("3346050969815830784", { main_id: "* f01 Ori" })],
      [],
      solve,
      patch,
      (gaia, name) =>
        gaia === "3346050969815830784" && name === "* f01 Ori"
          ? "69 Orionis"
          : undefined,
    );
    expect(star.details.simbad).toBe("f01 Ori");
    expect(star.details.wikipedia).toBe("69 Orionis");
  });

  it("keeps the stars on the photograph and in the margin around it", () => {
    const stars = buildStars(
      [
        gaiaRow(500, 500, { source_id: "1" }),
        gaiaRow(-40, 1040, { source_id: "2" }),
        gaiaRow(-60, 500, { source_id: "3" }),
        gaiaRow(500, 1060, { source_id: "4" }),
      ],
      [],
      [],
      solve,
      patch,
    );
    expect(stars.map((star) => star.details.gaia)).toEqual(["1", "2"]);
  });

  it("leaves out a star without a brightness, a distance or the range of its distance", () => {
    const stars = buildStars(
      [
        gaiaRow(500, 500, { source_id: "1", phot_g_mean_mag: null }),
        gaiaRow(500, 500, {
          source_id: "2",
          r_med_photogeo: null,
          r_med_geo: null,
        }),
        gaiaRow(500, 500, { source_id: "3", r_lo_photogeo: null }),
        gaiaRow(500, 500, { source_id: "4", r_hi_photogeo: null }),
      ],
      [],
      [],
      solve,
      patch,
    );
    expect(stars).toEqual([]);
  });

  it("puts the brightest first, and stars equally bright in the order of their Gaia numbers", () => {
    const stars = buildStars(
      [
        gaiaRow(100, 100, { source_id: "3131243815503954305" }),
        gaiaRow(200, 200, { source_id: "3131243815503954304" }),
        gaiaRow(300, 300, { source_id: "1", phot_g_mean_mag: 14.2 }),
        gaiaRow(400, 400, { source_id: "2", phot_g_mean_mag: 6.1 }),
      ],
      [],
      [],
      solve,
      patch,
    );
    expect(stars.map((star) => star.details.gaia)).toEqual([
      "2",
      "3131243815503954304",
      "3131243815503954305",
      "1",
    ]);
  });

  it("places each star on the photograph where the plate solve puts it", () => {
    const [star] = buildStars([gaiaRow(123.5, 456.5)], [], [], solve, patch);
    expect(star.x).toBeCloseTo(123.5, 6);
    expect(star.y).toBeCloseTo(456.5, 6);
  });

  it("adds what SIMBAD lists to the star it names by its Gaia number", () => {
    const [listed, unlisted] = buildStars(
      [
        gaiaRow(100, 100, { source_id: "11", phot_g_mean_mag: 9 }),
        gaiaRow(200, 200, { source_id: "22", phot_g_mean_mag: 10 }),
      ],
      [simbadRow("11", { main_id: "HD 46150", sp_type: "O5V" })],
      [],
      solve,
      patch,
    );
    expect(listed.details).toMatchObject({
      simbad: "HD 46150",
      spectralType: "O5V",
    });
    expect(unlisted.details.simbad).toBeUndefined();
  });

  it("gives a star whose main name no one would say the best of its other names", () => {
    const alias = (gaia: string, id: string): AliasRow => ({
      gaia_id: `Gaia DR3 ${gaia}`,
      id,
    });
    const [renamed, unchanged] = buildStars(
      [
        gaiaRow(100, 100, { source_id: "11", phot_g_mean_mag: 9 }),
        gaiaRow(200, 200, { source_id: "22", phot_g_mean_mag: 10 }),
      ],
      [
        simbadRow("11", { main_id: "IRAS 06291+0456" }),
        simbadRow("22", { main_id: "HD 46150" }),
      ],
      [
        alias("11", "Cl* NGC 2244     PS     151"),
        alias("11", "NGC  2244   131"),
        alias("22", "V* V999 Mon"),
      ],
      solve,
      patch,
    );
    expect(renamed.details).toMatchObject({
      simbad: "IRAS 06291+0456",
      alias: "NGC 2244 131",
    });
    expect(unchanged.details.simbad).toBe("HD 46150");
    expect(unchanged.details.alias).toBeUndefined();
  });

  it("keeps only the general fit for NGC 2244 349, an A9 star the hot-star fit puts at 17,380 K", () => {
    const [star] = buildStars(
      [gaiaRow(500, 500, { source_id: "11" })],
      [simbadRow("11")],
      [],
      solve,
      patch,
    );
    expect(star.details.temperature).toBe(9880);
    expect(star.details.hotStarTemperature).toBeUndefined();
    expect(star.details.hotStarTemperatureRange).toBeUndefined();
  });

  it("preserves missing uncertainties in both fits when the details are saved", () => {
    const [star] = buildStars(
      [
        gaiaRow(500, 500, {
          teff_gspphot_lower: null,
          teff_esphs_uncertainty: null,
        }),
      ],
      [],
      [],
      solve,
      patch,
    );
    expect(JSON.parse(JSON.stringify(star.details))).toMatchObject({
      temperatureRange: null,
      hotStarTemperatureRange: null,
    });
  });

  it("keeps the hot-star fit for a B star, with its range when that's wide", () => {
    const [star] = buildStars(
      [gaiaRow(500, 500, { source_id: "11", teff_esphs_uncertainty: 2100 })],
      [simbadRow("11", { sp_type: "B1V" })],
      [],
      solve,
      patch,
    );
    expect(star.details.hotStarTemperature).toBe(17_380);
    expect(star.details.hotStarTemperatureRange).toEqual([15_280, 19_480]);
  });
});

describe("the hot-star fit", () => {
  it("is left out for a star SIMBAD lists as type A5 or cooler", () => {
    for (const type of ["A5", "A9V", "F0", "G2V", "K3III", "M1"]) {
      expect(hotStarFitApplies(type), type).toBe(false);
    }
  });

  it("is kept for a hotter star, or one SIMBAD gives no type for", () => {
    for (const type of ["O5V", "B1V", "A0", "A4V", "", null, undefined]) {
      expect(hotStarFitApplies(type), String(type)).toBe(true);
    }
  });
});

describe("distances", () => {
  it("chooses the photogeometric distance and its range when there is one, in light-years", () => {
    expect(distances(gaiaRow(0, 0))).toEqual({
      distance: 1450 * 3.261563777,
      nearest: 1420 * 3.261563777,
      farthest: 1490 * 3.261563777,
      fromParallaxAlone: false,
    });
  });

  it("falls back to the distance from the parallax alone, and says so", () => {
    const row = gaiaRow(0, 0, {
      r_med_photogeo: null,
      r_lo_photogeo: null,
      r_hi_photogeo: null,
    });
    expect(distances(row)).toEqual({
      distance: 1500 * 3.261563777,
      nearest: 1400 * 3.261563777,
      farthest: 1600 * 3.261563777,
      fromParallaxAlone: true,
    });
  });
});

describe("wideRange", () => {
  it("saves a range wider than a fifth of the temperature, rounded to tens", () => {
    expect(wideRange(10_000, 8_996, 11_004)).toEqual([9000, 11_000]);
  });

  it("leaves out a range a fifth of the temperature or narrower", () => {
    expect(wideRange(10_000, 9000, 11_000)).toBeUndefined();
    expect(wideRange(10_000, 9800, 10_200)).toBeUndefined();
  });

  it("marks a missing bound only when there is a temperature", () => {
    expect(wideRange(null, 8000, 12_000)).toBeUndefined();
    expect(wideRange(10_000, null, 12_000)).toBeNull();
    expect(wideRange(10_000, 8000, null)).toBeNull();
  });
});

describe("rounded", () => {
  it("rounds to decimal places, or to tens with -1", () => {
    expect(rounded(0.67345, 3)).toBe(0.673);
    expect(rounded(9876.5, -1)).toBe(9880);
  });

  it("gives nothing for a measurement Gaia didn't make", () => {
    expect(rounded(null, 3)).toBeUndefined();
  });
});

describe("fromSimbad", () => {
  it("gives nothing for a star SIMBAD doesn't list", () => {
    expect(fromSimbad(undefined)).toEqual({});
  });

  it("leaves out what SIMBAD doesn't give", () => {
    const row = simbadRow("11", { otype: null, sp_type: null, nbref: 0 });
    expect(fromSimbad(row)).toEqual({
      simbad: "NGC 2244 349",
      kind: undefined,
      spectralType: undefined,
      papers: undefined,
    });
  });

  it("calls a star by its IAU name even when people can say its main name", () => {
    const row = simbadRow("11", { main_id: "* ksi Per" });
    expect(
      fromSimbad(row, ["* ksi Per", "NAME Menkhib", "NAME Menkib"]),
    ).toMatchObject({ simbad: "ksi Per", alias: "Menkib" });
  });

  it("gives no other name to a star people can call by its main name", () => {
    const row = simbadRow("11", { main_id: "HD 46150" });
    expect(fromSimbad(row, ["V* V999 Mon"]).alias).toBeUndefined();
  });

  it("gives no other name when none of a star's other names is one people use", () => {
    const row = simbadRow("11", { main_id: "2MASS J06342882+0431039" });
    expect(fromSimbad(row, ["TASS4 663391"]).alias).toBeUndefined();
  });
});

describe("motion and brightness changes", () => {
  function details(values: Partial<GaiaRow>) {
    return buildStars([gaiaRow(500, 500, values)], [], [], solve, patch)[0]
      .details;
  }

  const moving = {
    pm: 123.6,
    pmra_error: 1,
    pmdec_error: 2,
    visibility_periods_used: 10,
    ipd_frac_multi_peak: 2,
  };
  it("keeps fast motion only when both components are measured precisely and the positions fit well", () => {
    expect(details(moving).properMotion).toBe(124);
    for (const change of [
      { pm: 99 },
      { pmra_error: null },
      { pmra_error: 10, pmdec_error: 10 },
      { ruwe: 1.5 },
      { visibility_periods_used: 9 },
      { ipd_frac_multi_peak: 3 },
    ]) {
      expect(details({ ...moving, ...change }).properMotion).toBeUndefined();
    }
  });

  it("keeps somewhat slower motion for a star SIMBAD lists as fast", () => {
    const listed = (pm: number) =>
      buildStars(
        [gaiaRow(500, 500, { ...moving, pm })],
        [simbadRow(gaiaRow(500, 500).source_id, { otype: "PM*" })],
        [],
        solve,
        patch,
      )[0].details.properMotion;
    expect(listed(72)).toBe(72);
    expect(listed(49)).toBeUndefined();
  });

  const varying = {
    best_class_name: "RS",
    num_selected_g_fov: 30,
    trimmed_range_mag_g_fov: 0.237,
    std_dev_over_rms_err_mag_g_fov: 3,
    iqr_mag_g_fov: 0.03,
  };
  it("keeps a variable star's trimmed range only when many readings show a clear change", () => {
    expect(details(varying).brightnessRange).toBe(24);
    for (const change of [
      { best_class_name: "AGN" },
      { best_class_name: null },
      { num_selected_g_fov: 29 },
      { trimmed_range_mag_g_fov: 0.09 },
      { std_dev_over_rms_err_mag_g_fov: 2 },
      { iqr_mag_g_fov: 0.02 },
    ]) {
      expect(
        details({ ...varying, ...change }).brightnessRange,
      ).toBeUndefined();
    }
  });
});
