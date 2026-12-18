import { it, expect } from "vitest";
import { starHorseEstimate, starHorseQuery } from "./starhorse.ts";

it("asks for a circle around the photograph on either side of the equator", () => {
  for (const centerDec of [10, -10]) {
    const query = starHorseQuery({ centerRa: 22, centerDec, radius: 1 });
    const params = new URLSearchParams(query);
    expect(params.get("-c")).toBe(
      "22.000000 " + (centerDec < 0 ? "-" : "+") + "10.000000",
    );
    expect(Number(params.get("-c.rd"))).toBeGreaterThan(1);
    expect(params.get("-out.max")).toBe("unlimited");
  }
});
const row = {
  Source: "1",
  FlagOut: 0,
  fidelity: 1,
  mass16: 0.9,
  mass50: 1,
  mass84: 1.12,
  teff16: 5700,
  teff50: 5772,
  teff84: 5850,
  logg16: 4.4,
  logg50: 4.438,
  logg84: 4.5,
};

it("uses the Sun as the unit for both estimates", () => {
  expect(starHorseEstimate(row)).toMatchObject({ radius: 1, luminosity: 1 });
  const larger = starHorseEstimate({
    ...row,
    logg16: 3.8,
    logg50: 4.438 - Math.log10(4),
    logg84: 3.9,
    teff16: 11000,
    teff50: 11544,
    teff84: 12000,
  });
  expect(larger?.radius).toBeCloseTo(2);
  expect(larger?.luminosity).toBeCloseTo(64);
});

it("rejects flagged fits and missing, reversed or wide intervals", () => {
  for (const change of [
    { FlagOut: 1 },
    { fidelity: 0.9 },
    { mass16: null },
    { mass84: 1.3 },
    { teff16: 5900 },
    { teff84: 7000 },
    { logg16: 4 },
    { logg50: null },
  ]) {
    expect(starHorseEstimate({ ...row, ...change })).toBeUndefined();
  }
});
