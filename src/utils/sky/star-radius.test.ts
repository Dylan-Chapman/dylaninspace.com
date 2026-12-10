import { describe, expect, it } from "vitest";
import { starRadius } from "@/utils/sky/star-radius";

describe("starRadius", () => {
  it("draws the faintest stars shown smallest, and each magnitude brighter larger", () => {
    expect(starRadius(4.5, 4.5)).toBe(0.6);
    expect(starRadius(3.5, 4.5)).toBe(0.9);
    expect(starRadius(-1.5, 4.5)).toBe(2.4);
    expect(starRadius(-1.5, 4.5, 0.2)).toBe(1.8);
  });
});
