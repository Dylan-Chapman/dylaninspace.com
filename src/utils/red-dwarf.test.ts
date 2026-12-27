import { describe, expect, it } from "vitest";
import { isRedDwarf } from "./red-dwarf";

const measured = { gaia: "1", parallax: 33.9, parallaxError: 0.02 };
// HD 46375B, type M2V.
const star = { magnitude: 11.2, color: 2.27, distance: 96, details: measured };

describe("a red dwarf", () => {
  it("is red, and gives off little light for its distance", () => {
    expect(isRedDwarf(star)).toBe(true);
    expect(isRedDwarf({ ...star, color: 1 })).toBe(false);
    expect(isRedDwarf({ ...star, distance: 3000 })).toBe(false);
  });

  it("isn't an orange star that dust has reddened and dimmed", () => {
    // 7.5 magnitudes from 10 parsecs and a color of 1.7, behind dust that
    // dims it by one magnitude.
    const orange = { ...star, magnitude: 8.5, distance: 32.6156, color: 2.2 };
    expect(isRedDwarf(orange)).toBe(false);
  });

  it("needs a well-measured distance and a color", () => {
    const details = { ...measured, parallaxError: 10 };
    expect(isRedDwarf({ ...star, details })).toBe(false);
    expect(isRedDwarf({ ...star, color: null })).toBe(false);
  });

  it("isn't one that SIMBAD lists as something else, or that Gaia finds too hot", () => {
    const listed = (kind: string) =>
      isRedDwarf({ ...star, details: { ...measured, kind } });
    expect(listed("PM*")).toBe(true);
    expect(listed("Y*O")).toBe(false);
    const details = { ...measured, temperature: 5000 };
    expect(isRedDwarf({ ...star, details })).toBe(false);
  });
});
