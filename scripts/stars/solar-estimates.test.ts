import { expect, it } from "vitest";
import {
  solarEstimate,
  sourceRanges,
  uniqueMatches,
} from "./solar-estimates.ts";

it("joins adjacent sky patches without rounding the ends of Gaia numbers", () => {
  const step = 1n << 43n;
  const a = step * 300000n;
  expect(
    sourceRanges(
      [a + step, a, a + 1n, a + 3n * step].map(String),
      "dr3_source_id",
    ),
  ).toBe(
    `dr3_source_id BETWEEN ${a} AND ${a + 2n * step - 1n} OR dr3_source_id BETWEEN ${a + 3n * step} AND ${a + 4n * step - 1n}`,
  );
});
it("rejects matches where a star split or two stars merged between releases", () => {
  const matches = [
    ["1", "4"],
    ["1", "5"],
    ["2", "6"],
    ["3", "6"],
    ["7", "8"],
  ].map(([dr3_source_id, source_id]) => ({ dr3_source_id, source_id }));
  expect([...uniqueMatches(matches)]).toEqual([["7", "8"]]);
});
const star = {
  gaia: "1",
  ruwe: 1,
  parallax: 4,
  parallaxError: 0.03,
  temperature: 6640,
};
const current = {
  source_id: "2",
  flags_flame: "0010",
  teff_gspphot: 6580,
  radius_gspphot: 1.95,
  radius_flame: 1.946,
  radius_flame_lower: 1.91,
  radius_flame_upper: 1.98,
  lum_flame: 6.363,
  lum_flame_lower: 6.11,
  lum_flame_upper: 6.65,
  mass_flame: 1.402,
  mass_flame_lower: 1.38,
  mass_flame_upper: 1.43,
};
const old = { ...current, source_id: "1", flags_flame: "00", lum_flame: 6.63 };
it("uses the DR4 values and number after checking DR3", () => {
  expect(solarEstimate(star, old, current)).toEqual({
    dr4: "2",
    radius: 1.95,
    luminosity: 6.36,
    mass: 1.4,
  });
});
it("leaves out estimates for poor distances, possible companions, hot stars and variables", () => {
  for (const change of [
    { ruwe: 1.5 },
    { parallax: 0.2 },
    { kind: "EB*" },
    { spectralType: "O5V" },
    { variable: "RS" },
    { hotStarTemperature: 13000 },
  ]) {
    expect(solarEstimate({ ...star, ...change }, old, current)).toBeUndefined();
  }
});
it("requires consistent temperatures, radii and luminosities with bounds in both releases", () => {
  for (const change of [
    { teff_gspphot: 5100 },
    { flags_flame: "0110" },
    { flags_flame: "3010" },
    { radius_flame_lower: null },
    { lum_flame_upper: 10 },
    { lum_flame: 4, lum_flame_lower: 3.8, lum_flame_upper: 4.2 },
  ]) {
    expect(solarEstimate(star, old, { ...current, ...change })).toBeUndefined();
  }
  for (const change of [
    { flags_flame: "01" },
    { radius_gspphot: 1.4 },
    { lum_flame_lower: null },
    { radius_flame_upper: 2.8 },
  ])
    expect(solarEstimate(star, { ...old, ...change }, current)).toBeUndefined();
});
it("keeps the size and luminosity when mass is missing, uncertain or inconsistent", () => {
  for (const change of [
    { flags_flame: "10" },
    { mass_flame: null },
    { mass_flame_upper: 2 },
    { mass_flame: 1.7, mass_flame_lower: 1.6, mass_flame_upper: 1.8 },
  ]) {
    const result = solarEstimate(star, { ...old, ...change }, current);
    expect(result?.radius).toBe(1.95);
    expect(result?.mass).toBeUndefined();
  }
});

const check = { radius: 1.96, luminosity: 6.5, mass: 1.42, gravity: 4.1 };

it("accepts a different DR3 spectrum fit only when DR4 and StarHorse support both comparisons", () => {
  const different = { ...old, radius_gspphot: 1.3 };
  expect(solarEstimate(star, different, current, check)?.radius).toBe(1.95);
  for (const change of [{ radius: 1.4 }, { luminosity: 4 }]) {
    expect(
      solarEstimate(star, different, current, { ...check, ...change }),
    ).toBeUndefined();
  }
  expect(
    solarEstimate(star, different, { ...current, radius_gspphot: 1.2 }, check),
  ).toBeUndefined();
  expect(
    solarEstimate(
      star,
      {
        ...different,
        lum_flame: 4,
        lum_flame_lower: 3.9,
        lum_flame_upper: 4.2,
      },
      current,
      check,
    ),
  ).toBeUndefined();
});

it("checks a missing DR3 mass against StarHorse only for high gravity stars", () => {
  const missing = { ...old, flags_flame: "20", mass_flame: null };
  expect(solarEstimate(star, missing, current, check)?.mass).toBe(1.4);
  for (const change of [{ gravity: 3.9 }, { mass: 1.2 }, { luminosity: 4 }]) {
    expect(
      solarEstimate(star, missing, current, { ...check, ...change })?.mass,
    ).toBeUndefined();
  }
  expect(
    solarEstimate(star, { ...old, flags_flame: "10" }, current, check)?.mass,
  ).toBeUndefined();
});

it("omits just the mass when StarHorse strongly disagrees", () => {
  const estimate = solarEstimate(star, old, current, { ...check, mass: 1 });
  expect(estimate?.radius).toBe(1.95);
  expect(estimate?.mass).toBeUndefined();
});
