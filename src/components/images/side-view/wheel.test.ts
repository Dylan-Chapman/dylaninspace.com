import { describe, expect, it } from "vitest";
import { wheelTurned } from "./wheel";

const middle = { x: 200, y: 400 };
const at = (x: number, y: number) => ({ x: 200 + x, y: 400 + y });
const turned = (from: [number, number], to: [number, number]) =>
  wheelTurned(at(...from), at(...to), middle, 80);

describe("wheelTurned", () => {
  it("turns clockwise for a drag right at the top, left at the bottom, down at the right or up at the left", () => {
    expect(turned([0, -150], [20, -150])).toBeGreaterThan(0);
    expect(turned([0, 150], [-20, 150])).toBeGreaterThan(0);
    expect(turned([150, 0], [150, 20])).toBeGreaterThan(0);
    expect(turned([-150, 0], [-150, -20])).toBeGreaterThan(0);
  });

  it("turns the other way for the opposite drag", () => {
    expect(turned([0, 150], [20, 150])).toBeCloseTo(
      -turned([0, 150], [-20, 150]),
    );
  });

  it("turns as far as the finger goes around the middle", () => {
    expect(turned([0, -100], [100, 0])).toBeCloseTo(90);
  });

  it("doesn't turn for a drag straight toward the middle or away from it", () => {
    expect(turned([0, 150], [0, 100])).toBeCloseTo(0);
  });

  it("barely turns for a small movement at the middle, instead of spinning", () => {
    expect(Math.abs(turned([1, 0], [0, 1]))).toBeLessThan(0.1);
    expect(turned([0, 0], [5, 0])).toBe(0);
  });
});
