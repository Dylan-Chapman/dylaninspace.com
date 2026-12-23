import { describe, expect, it } from "vitest";
import {
  DISTANCES,
  lookupQueries,
  VARIABILITY,
  withDistances,
  withLookedUp,
  type LookupRow,
  type StarRow,
} from "./queries.ts";

const distanceQueries = (ids: string[]) => lookupQueries(DISTANCES, ids);

const ids = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    String(4000000000000000000n + BigInt(i)),
  );

const idsIn = (query: string) => query.match(/IN \(([^)]*)\)/)![1].split(", ");

describe("looking stars up", () => {
  it("asks about 2,500 stars in batches of at most 1,000, each star once", () => {
    const queries = distanceQueries(ids(2500));
    expect(queries.map((query) => idsIn(query).length)).toEqual([
      1000, 1000, 500,
    ]);
    expect(queries.flatMap(idsIn)).toEqual(ids(2500));
  });

  it("reads the lookup's columns from its table", () => {
    expect(lookupQueries(VARIABILITY, ["11", "22"])).toEqual([
      `SELECT source_id, best_class_name
FROM gaiadr3.vari_classifier_result
WHERE source_id IN (11, 22)`,
    ]);
  });

  it("asks nothing when there are no stars", () => {
    expect(distanceQueries([])).toEqual([]);
  });

  it("makes the same batches from the same stars in any order, so their saved answers are used again", () => {
    expect(distanceQueries(ids(2500).toReversed())).toEqual(
      distanceQueries(ids(2500)),
    );
  });

  it("sorts stars by number, not as text", () => {
    expect(idsIn(distanceQueries(["900", "1000", "95"])[0])).toEqual([
      "95",
      "900",
      "1000",
    ]);
  });
});

describe("matching distances to stars", () => {
  const star = (source_id: string): StarRow => ({
    source_id,
    ra: 1,
    dec: 2,
    phot_g_mean_mag: 12,
    bp_rp: 0.8,
    phot_bp_rp_excess_factor: 1.2,
    parallax: 1,
    parallax_error: 0.1,
    pm: null,
    pmra: null,
    pmdec: null,
    pmra_error: null,
    pmdec_error: null,
    visibility_periods_used: null,
    ipd_frac_multi_peak: null,
    ruwe: 1,
    teff_gspphot: 5800,
    teff_gspphot_lower: 5700,
    teff_gspphot_upper: 5900,
  });
  const distance = (
    source_id: string,
    parsecs: number,
  ): LookupRow<typeof DISTANCES> => ({
    source_id,
    r_med_geo: parsecs,
    r_lo_geo: parsecs - 10,
    r_hi_geo: parsecs + 10,
    r_med_photogeo: parsecs,
    r_lo_photogeo: parsecs - 5,
    r_hi_photogeo: parsecs + 5,
  });

  it("gives each star the distance with its number, whatever order they came back in", () => {
    const matched = withDistances(
      [star("11"), star("22")],
      [distance("22", 200), distance("11", 100)],
    );
    expect(matched.map((row) => [row.source_id, row.r_med_geo])).toEqual([
      ["11", 100],
      ["22", 200],
    ]);
    expect(matched[0]).toMatchObject({ ...star("11"), ...distance("11", 100) });
  });

  it("leaves out a star with no distance", () => {
    const matched = withDistances(
      [star("11"), star("22")],
      [distance("22", 200)],
    );
    expect(matched.map((row) => row.source_id)).toEqual(["22"]);
  });
});

describe("matching what a lookup found to stars", () => {
  const stars = [{ source_id: "11" }, { source_id: "22" }];

  it("gives each star what was found for it, whatever order it came back in", () => {
    expect(
      withLookedUp(stars, VARIABILITY, [
        { source_id: "22", best_class_name: "RS" },
        { source_id: "11", best_class_name: "SOLAR_LIKE" },
      ]),
    ).toEqual([
      { source_id: "11", best_class_name: "SOLAR_LIKE" },
      { source_id: "22", best_class_name: "RS" },
    ]);
  });

  it("keeps a star the lookup found nothing for, with nothing in its columns", () => {
    expect(withLookedUp(stars, VARIABILITY, [])).toEqual([
      { source_id: "11", best_class_name: null },
      { source_id: "22", best_class_name: null },
    ]);
  });
});
