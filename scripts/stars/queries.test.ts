import { describe, expect, it } from "vitest";
import {
  distanceQueries,
  withDistances,
  type DistanceRow,
  type StarRow,
} from "./queries.ts";

const ids = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    String(4000000000000000000n + BigInt(i)),
  );

const idsIn = (query: string) => query.match(/IN \(([^)]*)\)/)![1].split(", ");

describe("asking for distances", () => {
  it("asks about 2,500 stars in batches of at most 1,000, each star once", () => {
    const queries = distanceQueries(ids(2500));
    expect(queries.map((query) => idsIn(query).length)).toEqual([
      1000, 1000, 500,
    ]);
    expect(queries.flatMap(idsIn)).toEqual(ids(2500));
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
    parallax: 1,
    parallax_error: 0.1,
    ruwe: 1,
    teff_gspphot: 5800,
    teff_gspphot_lower: 5700,
    teff_gspphot_upper: 5900,
    best_class_name: null,
    teff_esphs: null,
    teff_esphs_uncertainty: null,
  });
  const distance = (source_id: string, parsecs: number): DistanceRow => ({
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
