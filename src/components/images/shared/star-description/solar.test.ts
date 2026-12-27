import { expect, it } from "vitest";
import { said, star } from "./test-helpers";
import { measurementsOf } from "./measurements";
import { compareWithSun } from "./solar";

const solar = { dr4: "123", radius: 1.95, luminosity: 6.36 };
it("compares widths and total light, keeping temperature and location", () => {
  const { where, nature } = said(
    star({ solar, temperature: 12_000, distinction: "near" }),
  );
  expect(where).toContain("closer to us than 99%");
  expect(nature).toContain("twice as hot");
  expect(nature).toContain(
    "Gaia estimates it’s twice as wide as the Sun and gives off six times as much light.",
  );
});
it("rounds small fractions, similar stars and large multiples", () => {
  expect(compareWithSun({ ...solar, radius: 0.49, luminosity: 0.076 })).toMatch(
    /half as wide.*8% as much/,
  );
  expect(compareWithSun({ ...solar, radius: 1.01, luminosity: 1.02 })).toMatch(
    /about as wide.*about as much/,
  );
  expect(compareWithSun({ ...solar, radius: 2.5, luminosity: 10 })).toMatch(
    /2.5 times as wide.*ten times/,
  );
  expect(compareWithSun({ ...solar, radius: 3.78, luminosity: 506 })).toMatch(
    /four times as wide.*510 times/,
  );
});
it("lists the matching DR4 number even when mass is uncertain", () => {
  expect(measurementsOf(star({ solar }))).toMatchObject({
    dr4: "123",
    mass: undefined,
  });
  expect(
    measurementsOf(star({ solar: { ...solar, mass: 0.74 } })).mass,
  ).toContain("74%");
  expect(
    measurementsOf(star({ solar: { ...solar, mass: 1.4 } })).mass,
  ).toContain("1.4 times");
});
it("keeps solar estimates out of galaxy descriptions", () => {
  expect(said(star({ solar, kind: "G?" })).nature).toBeUndefined();
});
