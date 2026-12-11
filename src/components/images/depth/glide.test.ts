import { describe, expect, it } from "vitest";
import { glideStep } from "./glide";

describe("glideStep", () => {
  it("moves at its pace once under way and far from a stop", () => {
    expect(glideStep(10, 0.006, 1000, 16)).toBeCloseTo(0.096);
  });

  it("starts slowly from a stop", () => {
    const step = glideStep(10, 0.006, 16, 16);
    expect(step).toBeGreaterThan(0);
    expect(step).toBeLessThan(0.01);
  });

  it("slows toward its next stop", () => {
    expect(glideStep(0.05, 0.006, 1000, 16)).toBeLessThan(0.096);
  });

  it("comes to rest exactly at the stop", () => {
    expect(glideStep(0.0001, 0.006, 1000, 16)).toBe(0.0001);
  });

  it("reaches the stop in a little more time than its pace alone takes", () => {
    let left = 3;
    let moving = 0;
    while (left > 0) {
      moving += 16;
      left -= glideStep(left, 0.006, moving, 16);
    }
    expect(moving).toBeGreaterThan(500);
    expect(moving).toBeLessThan(800);
  });

  it("glides backward too", () => {
    expect(glideStep(-10, 0.006, 1000, 16)).toBeCloseTo(-0.096);
  });
});
