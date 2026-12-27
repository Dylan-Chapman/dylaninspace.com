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
  });

  it("explains how a star as hot as the Sun can be much brighter", () => {
    const solar = { dr4: "1", radius: 3.5, luminosity: 10 };
    expect(said(star({ temperature: 5770, solar })).nature).toBe(
      "Its surface is about as hot as the Sun’s, but Gaia estimates it’s 3.5 times as wide, so it gives off ten times as much light.",
    );
  });

  it("says when a star is much like the Sun in every way", () => {
    const solar = { dr4: "1", radius: 1.02, luminosity: 1.06 };
    expect(said(star({ temperature: 5760, solar })).nature).toBe(
      "By Gaia’s estimates, it closely resembles the Sun in temperature, size and the light it gives off.",
    );
    const brighter = { ...solar, luminosity: 1.2 };
    expect(said(star({ temperature: 5760, solar: brighter })).nature).toContain(
      "about as hot",
    );
  });

  it("explains unusual elements only in stars hot enough to have calm outer layers", () => {
    const nature = (spectralType: string) =>
      said(star({ kind: "Pe*", spectralType })).nature;
    expect(nature("A0p")).toContain("gravity");
    expect(nature("kA3hA7mA9")).toContain("gravity");
    expect(nature("M3")).toBeUndefined();
  });

  it("explains how a cooler star can be as bright as the Sun", () => {
    const solar = { dr4: "1", radius: 1.3, luminosity: 0.97 };
    expect(said(star({ temperature: 4900, solar })).nature).toBe(
      "Gaia estimates it gives off about as much light as the Sun, but it’s 1.3 times as wide and has a cooler surface.",
    );
  });

  it("only compares a star with the Sun when its width explains little", () => {
    const solar = { dr4: "1", radius: 0.8, luminosity: 0.4 };
    expect(said(star({ temperature: 4900, solar })).nature).toMatch(
      /^Gaia estimates it’s 80% as wide/,
    );
  });

  it("explains a star's kind after describing the star itself", () => {
    expect(said(star({ kind: "RG*", temperature: 3800 })).nature).toMatch(
      /cooler.*red giant/,
    );
  });
});
