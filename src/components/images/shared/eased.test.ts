import { describe, expect, it } from "vitest";
import { eased } from "./eased";

describe("eased", () => {
  it("starts and ends at rest, halfway through at half the time", () => {
    expect(eased(0)).toBe(0);
    expect(eased(0.5)).toBeCloseTo(0.5);
    expect(eased(1)).toBe(1);
    expect(eased(0.01)).toBeLessThan(0.001);
  });

  it("picks up speed smoothly, with no jolt as it sets off or levels out", () => {
    const step = 0.001;
    const speed = (time: number) => (eased(time + step) - eased(time)) / step;
    const pickup = (time: number) => (speed(time + step) - speed(time)) / step;
    expect(pickup(0)).toBeLessThan(0.2);
    expect(pickup(0.246)).toBeLessThan(0.5);
    expect(pickup(0.125)).toBeGreaterThan(5);
  });

  it("goes at a steady pace between", () => {
    expect(eased(0.5) - eased(0.4)).toBeCloseTo(eased(0.7) - eased(0.6));
  });
});
