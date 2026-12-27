import { describe, expect, it } from "vitest";
import { said, star } from "./test-helpers";

const near = { likely: 96, nearest: 95, farthest: 97 };
const measured = { parallax: 33.9, parallaxError: 0.02 };
const redDwarf = (details = {}) => ({
  ...star({ ...measured, ...details }, near),
  color: 2.27,
});

describe("what a star is", () => {
  it("says a red dwarf's kind and how cool it is in one sentence", () => {
    expect(said(redDwarf({ temperature: 3800 })).nature).toBe(
      "It’s a red dwarf, the most common kind of star in our galaxy, with a surface about 2,000 degrees cooler than the Sun’s.",
    );
    expect(said(redDwarf()).nature).toBe(
      "It’s a red dwarf, the most common kind of star in our galaxy.",
    );
  });

  it("explains how a star cooler than the Sun can be much brighter", () => {
    const giant = {
      temperature: 4700,
      solar: { dr4: "1", radius: 11.8, luminosity: 61 },
    };
    expect(said(star(giant)).nature).toBe(
      "Its surface is cooler than the Sun’s, but Gaia estimates it’s 12 times as wide, so it gives off 61 times as much light.",
    );
    expect(said(star({ ...giant, temperature: 5770 })).nature).toContain(
      "about as hot",
    );
  });

  it("explains a star's kind after describing the star itself", () => {
    expect(said(star({ kind: "RG*", temperature: 3800 })).nature).toMatch(
      /cooler.*red giant/,
    );
  });
});
