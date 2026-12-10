import { describe, expect, it } from "vitest";
import { faintestAt, strengths } from "./trip-fades";

describe("what the trip shows as it closes in", () => {
  it("shows the first panel in full on the ground", () => {
    const shown = strengths(1, 0.01);
    expect(shown.sky).toBe(1);
    expect(shown.frame).toBe(1);
    expect(shown.lateLandmark).toBe(0);
  });

  it("keeps the sky around the photograph until the photograph nearly fills the stage", () => {
    expect(strengths(40, 0.8).sky).toBe(1);
    expect(strengths(80, 0.95).sky).toBeLessThan(1);
  });

  it("names the landmark late, once the trip has made room for it", () => {
    expect(strengths(1.5, 0.02).lateLandmark).toBe(0);
    expect(strengths(3, 0.05).lateLandmark).toBe(1);
  });

  it("leaves only the photograph on arrival", () => {
    const shown = strengths(90, 1);
    expect(shown.sky).toBe(0);
    expect(shown.frame).toBe(0);
    expect(shown.starsOverPhotograph).toBe(0);
  });

  it("shows fainter stars as it closes in, down to a limit", () => {
    expect(faintestAt(1, 3.2)).toBe(3.2);
    expect(faintestAt(10, 3.2)).toBeCloseTo(4.7);
    expect(faintestAt(1000, 3.2)).toBe(6.5);
  });
});
