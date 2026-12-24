import { describe, expect, it } from "vitest";
import { coasted, dragSpeed, hasStopped } from "./flick";

describe("dragSpeed", () => {
  const dragged = (moments: [number, number][]) => {
    const speed = dragSpeed();
    for (const [time, turn] of moments) speed.remember(time, turn);
    return speed;
  };

  it("measures how fast the drawing was turning when the finger lifted", () => {
    const speed = dragged([
      [0, 10],
      [20, 12],
      [40, 14],
    ]);
    expect(speed.at(45)).toBeCloseTo(0.1);
  });

  it("counts only the end of the drag, so a slow start doesn't slow the flick", () => {
    const speed = dragged([
      [0, 10],
      [500, 10],
      [520, 12],
      [540, 14],
    ]);
    expect(speed.at(541)).toBeCloseTo(0.1);
  });

  it("is still after a finger rests before lifting, or after a tap", () => {
    expect(
      dragged([
        [0, 10],
        [20, 14],
      ]).at(200),
    ).toBe(0);
    expect(dragged([[0, 10]]).at(5)).toBe(0);
    expect(dragSpeed().at(5)).toBe(0);
  });

  it("forgets the last drag when a new one starts", () => {
    const speed = dragged([
      [0, 10],
      [20, 14],
    ]);
    speed.restart();
    expect(speed.at(25)).toBe(0);
  });
});

describe("coasted", () => {
  it("starts at the finger's speed, then slows to a stop", () => {
    expect(coasted(0.1, 1)).toBeCloseTo(0.1, 2);
    const first = coasted(0.1, 200);
    expect(coasted(0.1, 400) - first).toBeLessThan(first);
    expect(hasStopped(0.1, 200)).toBe(false);
    expect(hasStopped(0.1, 3000)).toBe(true);
  });
});
