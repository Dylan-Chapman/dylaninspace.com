import { describe, expect, it } from "vitest";
import { faintestAt, strengths } from "./trip-fades";

describe("what the trip shows as it closes in", () => {
  it("shows the first panel in full on the ground, without the photograph", () => {
    const shown = strengths(1, 0.01);
    expect(shown.names).toBe(1);
    expect(shown.compass).toBe(1);
    expect(shown.figure).toBe(1);
    expect(shown.sky).toBe(1);
    expect(shown.photograph).toBe(0);
    expect(shown.lateLandmark).toBe(0);
  });

  it("lets the names go before the pattern that holds the photograph", () => {
    const shown = strengths(4, 0.05);
    expect(shown.names).toBe(0);
    expect(shown.figure).toBe(1);
  });

  it("names the landmark late, once the panel's names have gone", () => {
    expect(strengths(3, 0.05).lateLandmark).toBe(1);
    expect(strengths(10, 0.1).lateLandmark).toBe(0);
  });

  it("shows nothing but the photograph on arrival", () => {
    const shown = strengths(90, 1);
    for (const [part, strength] of Object.entries(shown)) {
      expect(strength, part).toBe(part === "photograph" ? 1 : 0);
    }
  });

  it("shows fainter stars as it closes in, down to a limit", () => {
    expect(faintestAt(1, 3.2)).toBe(3.2);
    expect(faintestAt(10, 3.2)).toBeCloseTo(4.7);
    expect(faintestAt(1000, 3.2)).toBe(6.5);
  });
});
