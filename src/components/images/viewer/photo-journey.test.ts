import { describe, expect, it } from "vitest";
import { eased, journeyBetween, lookAt, type Seen } from "./photo-journey";

const limits = { fit: 0.125, actual: 1, closest: 5 };
const stage = { width: 1000, height: 800 };
const scaleOf = (...seen: Seen[]) => lookAt(seen, limits, stage).scale;

describe("lookAt", () => {
  it("looks six times closer at one star than at the whole photograph", () => {
    expect(lookAt([{ x: 300, y: 200 }], limits, stage)).toEqual({
      x: 300,
      y: 200,
      scale: 0.75,
    });
  });

  it("stops at twice the actual size of a small photograph", () => {
    const small = { fit: 0.5, actual: 1, closest: 5 };
    expect(lookAt([{ x: 0, y: 0 }], small, stage).scale).toBe(2);
  });

  it("fills half the stage with an object, however large or small", () => {
    expect(scaleOf({ x: 0, y: 0, width: 1600, height: 900 })).toBe(0.25);
    expect(scaleOf({ x: 0, y: 0, width: 100, height: 200 })).toBe(2);
    expect(scaleOf({ x: 0, y: 0, width: 4, height: 4 })).toBe(limits.closest);
  });

  it("keeps both stars of a pair that's far apart in view", () => {
    expect(scaleOf({ x: 0, y: 0 }, { x: 1600, y: 0 })).toBe(0.25);
  });

  it("looks between a pair, closer the closer together they are", () => {
    const pair = [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
    ];
    expect(lookAt(pair, limits, stage)).toEqual({ x: 150, y: 100, scale: 1.1 });
  });

  it("never looks closer than the photograph zooms", () => {
    const touching = [
      { x: 100, y: 100 },
      { x: 101, y: 100 },
    ];
    expect(scaleOf(...touching)).toBe(5);
  });
});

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

  it("takes longer to go farther, but never more than four seconds", () => {
    const close = { ...near, x: 1200 };
    const short = journeyBetween(near, close, 1000).duration;
    const long = journeyBetween(near, far, 1000).duration;
    expect(short).toBeLessThan(long);
    expect(long).toBeLessThanOrEqual(4000);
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

  it("takes no time to go nowhere", () => {
    expect(journeyBetween(near, near, 1000).duration).toBe(0);
  });
});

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
