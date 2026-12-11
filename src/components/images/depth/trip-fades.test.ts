import { describe, expect, it } from "vitest";
import {
  clearOfPhotograph,
  faintestAt,
  strengths,
  towardCloseUp,
} from "./trip-fades";

describe("what the trip shows as it closes in", () => {
  it("shows the first panel in full on the ground", () => {
    const shown = strengths(1, 0, 0.01);
    expect(shown.sky).toBe(1);
    expect(shown.frame).toBe(1);
    expect(shown.lateLandmark).toBe(0);
    expect(shown.closeUpNames).toBe(0);
  });

  it("keeps the sky around the photograph until the photograph nearly fills the stage", () => {
    expect(strengths(40, 1, 0.8).sky).toBe(1);
    expect(strengths(80, 1, 0.95).sky).toBeLessThan(1);
  });

  it("names the landmark late, once the trip has made room for it", () => {
    expect(strengths(1.5, 0.2, 0.02).lateLandmark).toBe(0);
    expect(strengths(3, 0.4, 0.05).lateLandmark).toBe(1);
  });

  it("writes the close-up's names as it reaches the close-up", () => {
    expect(strengths(3, 0.4, 0.05).closeUpNames).toBe(0);
    expect(strengths(10, 1, 0.1).closeUpNames).toBe(1);
  });

  it("leaves only the photograph on arrival", () => {
    const shown = strengths(90, 1, 1);
    expect(shown.sky).toBe(0);
    expect(shown.frame).toBe(0);
    expect(shown.starsOverPhotograph).toBe(0);
  });

  it("measures how far it has come toward the close-up as it zooms", () => {
    expect(towardCloseUp(1, 100)).toBe(0);
    expect(towardCloseUp(10, 100)).toBeCloseTo(0.5);
    expect(towardCloseUp(100, 100)).toBe(1);
    expect(towardCloseUp(1000, 100)).toBe(1);
  });

  it("counts a close-up no smaller than the first panel as reached from the start", () => {
    expect(towardCloseUp(1, 1)).toBe(1);
    expect(towardCloseUp(1, 0.5)).toBe(1);
  });

  it("fades a name out as the photograph's frame cuts it off", () => {
    expect(clearOfPhotograph(0)).toBe(1);
    expect(clearOfPhotograph(0.1)).toBeGreaterThan(0);
    expect(clearOfPhotograph(0.1)).toBeLessThan(1);
    expect(clearOfPhotograph(0.25)).toBe(0);
    expect(clearOfPhotograph(1)).toBe(0);
  });

  it("shows fainter stars as it closes in, down to the close-up's faintest", () => {
    expect(faintestAt(0, 3.2)).toBe(3.2);
    expect(faintestAt(0.5, 3.2)).toBeCloseTo(4.85);
    expect(faintestAt(1, 3.2)).toBe(6.5);
  });
});
