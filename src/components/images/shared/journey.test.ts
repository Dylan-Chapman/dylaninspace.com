import { describe, expect, it } from "vitest";
import { journeyBetween } from "./journey";

describe("journeyBetween", () => {
  const near = { x: 1000, y: 1000, scale: 0.5 };
  const far = { x: 7000, y: 4000, scale: 0.5 };
  const whole = { x: 4000, y: 3000, scale: 0.125 };

  it.each([
    ["from the whole photograph to a star", whole, near],
    ["from a star back to the whole photograph", near, whole],
    ["between two stars", near, far],
    ["closer to the same star", near, { ...near, scale: 1 }],
  ])("starts and ends exactly where it should, %s", (_, from, to) => {
    const { at } = journeyBetween(from, to, 1000);
    for (const [through, look] of [
      [0, from],
      [1, to],
    ] as const) {
      expect(at(through).x).toBeCloseTo(look.x, 4);
      expect(at(through).y).toBeCloseTo(look.y, 4);
      expect(at(through).scale).toBeCloseTo(look.scale, 6);
    }
  });

  it("pulls back on the way between stars that are far apart", () => {
    expect(journeyBetween(near, far, 1000).at(0.5).scale).toBeLessThan(0.25);
  });

  it("is longer the farther it goes", () => {
    const close = { ...near, x: 1200 };
    expect(journeyBetween(near, close, 1000).length).toBeLessThan(
      journeyBetween(near, far, 1000).length,
    );
  });

  it("moves the star steadily toward the middle as it dives", () => {
    const { at } = journeyBetween(whole, near, 1000);
    const fromMiddle = [0, 0.25, 0.5, 0.75, 1].map((through) => {
      const look = at(through);
      return (look.x - near.x) * look.scale;
    });
    expect(fromMiddle).toEqual([...fromMiddle].sort((a, b) => b - a));
    const still =
      (whole.x * whole.scale - near.x * near.scale) /
      (whole.scale - near.scale);
    const places = [0, 0.5, 1].map(
      (through) => (still - at(through).x) * at(through).scale,
    );
    expect(places[1]).toBeCloseTo(places[0], 4);
    expect(places[2]).toBeCloseTo(places[0], 4);
  });

  it("has no length when it goes nowhere", () => {
    expect(journeyBetween(near, near, 1000).length).toBe(0);
  });
});
