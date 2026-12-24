import { describe, expect, it } from "vitest";
import { COAST_MS, flickSpeed, speedKept } from "./flick";

describe("flickSpeed", () => {
  const dragged = (moments: [number, number][]) => {
    const speed = flickSpeed<"x" | "y">();
    for (const [time, x] of moments) speed.remember(time, { x, y: -x });
    return speed;
  };

  it("measures how fast each measure was changing when the fingers lifted", () => {
    const speed = dragged([
      [0, 10],
      [20, 12],
      [40, 14],
    ]).at(45);
    expect(speed?.x).toBeCloseTo(0.1);
    expect(speed?.y).toBeCloseTo(-0.1);
  });

  it("counts only the end of the drag, so a slow start doesn't slow the flick", () => {
    const speed = dragged([
      [0, 10],
      [500, 10],
      [520, 12],
      [540, 14],
    ]);
    expect(speed.at(541)?.x).toBeCloseTo(0.1);
  });

  it("is still after fingers rest before lifting, or after a tap", () => {
    expect(
      dragged([
        [0, 10],
        [20, 14],
      ]).at(200),
    ).toBeUndefined();
    expect(dragged([[0, 10]]).at(5)).toBeUndefined();
    expect(flickSpeed().at(5)).toBeUndefined();
  });

  it("forgets the last drag when a new one starts", () => {
    const speed = dragged([
      [0, 10],
      [20, 14],
    ]);
    speed.restart();
    expect(speed.at(25)).toBeUndefined();
  });
});

describe("speedKept", () => {
  it("slows a coasting view by the same amount however often the screen redraws", () => {
    expect(speedKept(16) ** 2).toBeCloseTo(speedKept(32));
    expect(speedKept(5 * COAST_MS)).toBeLessThan(0.01);
  });
});
