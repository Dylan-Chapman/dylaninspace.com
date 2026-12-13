import { describe, expect, it } from "vitest";
import { lightTravelYears } from "./redshift.ts";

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
