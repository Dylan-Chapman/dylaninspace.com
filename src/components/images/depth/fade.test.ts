import { describe, expect, it } from "vitest";
import { fadedToward } from "./fade";

describe("fading over time", () => {
  it("takes half a second for the whole fade", () => {
    expect(fadedToward(0, 1, 250)).toBeCloseTo(0.5, 9);
    expect(fadedToward(0, 1, 500)).toBe(1);
  });

  it("fades back toward Earth at the same pace", () => {
    expect(fadedToward(1, 0, 100)).toBeCloseTo(0.8, 9);
  });

  it("stops where the reader's distance says it should be", () => {
    expect(fadedToward(0.2, 0.3, 500)).toBe(0.3);
    expect(fadedToward(0.9, 0.3, 500)).toBe(0.3);
  });

  it("doesn't move without time passing", () => {
    expect(fadedToward(0.4, 1, 0)).toBe(0.4);
  });

  it("jumps straight there when the reader prefers reduced motion", () => {
    expect(fadedToward(0, 1, Infinity)).toBe(1);
    expect(fadedToward(1, 0, Infinity)).toBe(0);
  });
});
