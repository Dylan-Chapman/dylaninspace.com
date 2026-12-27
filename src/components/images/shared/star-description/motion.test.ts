import { describe, expect, it } from "vitest";
import { motionSentence } from "./motion";
import { star } from "./test-helpers";

// HD 25329, in front of the California Nebula.
const distance = { likely: 59.7, nearest: 59.6, farthest: 59.8 };
const fast = { properMotion: 2204, parallax: 54.6, parallaxError: 0.02 };

describe("how fast a star moves across the sky", () => {
  it("is told by the Moon's width, and as a speed when the distance is well measured", () => {
    expect(motionSentence(star(fast, distance))).toBe(
      "It’s moving quickly for a star, crossing the width of the full Moon in our sky about every 850 years. That’s at least 190 kilometers a second.",
    );
  });

  it("leaves out the speed when the distance or the fit is poor", () => {
    for (const poor of [{ parallaxError: 10 }, { ruwe: 2.3 }]) {
      const sentence = motionSentence(star({ ...fast, ...poor }, distance));
      expect(sentence).toContain("850 years");
      expect(sentence).not.toContain("kilometers");
    }
  });

  it("never rounds the speed up, since it's a least one", () => {
    const slower = star({ ...fast, properMotion: 2300 }, distance);
    expect(motionSentence(slower)).toContain("at least 190 kilometers");
  });

  it("says nothing without a rate from Gaia", () => {
    expect(motionSentence(star({ kind: "PM*" }))).toBeUndefined();
    expect(motionSentence(star())).toBeUndefined();
  });
});
