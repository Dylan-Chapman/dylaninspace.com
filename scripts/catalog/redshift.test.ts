import { describe, expect, it } from "vitest";
import { lightTravelYears, lightYearsAcross } from "./redshift.ts";

describe("how long a galaxy's light has traveled", () => {
  it("is nothing for a galaxy with no redshift", () => {
    expect(lightTravelYears(0)).toBe(0);
  });

  it("is about 1.3 billion years at a redshift of 0.1", () => {
    expect(lightTravelYears(0.1) / 1e9).toBeCloseTo(1.33, 1);
  });

  it("is about 7.9 billion years at a redshift of 1", () => {
    expect(lightTravelYears(1) / 1e9).toBeCloseTo(7.9, 1);
  });
});

describe("how large a galaxy is", () => {
  it("is about 135,000 light-years across for 0.5′ at a redshift of 0.07", () => {
    expect(lightYearsAcross(0.5, 0.07) / 1e3).toBeCloseTo(135, 0);
  });

  it("looks larger again past a redshift of about 1.6, since it was nearer when its light left", () => {
    expect(lightYearsAcross(0.1, 3)).toBeLessThan(lightYearsAcross(0.1, 1.5));
  });
});
