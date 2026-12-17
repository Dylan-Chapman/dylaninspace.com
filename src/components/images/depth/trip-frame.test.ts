import { describe, expect, it } from "vitest";
import { boxOf, type Point } from "@/utils/sky/chart";
import { drawnFrame, nameBesideFrame } from "./trip-frame";

const square = (side: number): Point[] => [
  [100, 100],
  [100 + side, 100],
  [100 + side, 100 + side],
  [100, 100 + side],
];

describe("drawnFrame", () => {
  it("enlarges a small photograph around its middle to 10 pixels across", () => {
    expect(drawnFrame(square(2))).toEqual([
      [96, 96],
      [106, 96],
      [106, 106],
      [96, 106],
    ]);
  });

  it("leaves a photograph that's already large enough as it is", () => {
    expect(drawnFrame(square(40))).toEqual(square(40));
  });
});

describe("nameBesideFrame", () => {
  const frame = square(20);
  const [width, size] = [60, 10];
  const boxAt = (away: Point) => {
    const [x, y] = nameBesideFrame(frame, away, width, size);
    const { top, bottom } = boxOf({ x, y, text: "", anchor: "middle" }, size);
    return { left: x - width / 2, right: x + width / 2, top, bottom };
  };
  const clear = (box: ReturnType<typeof boxAt>) =>
    box.left > 120 || box.right < 100 || box.top > 120 || box.bottom < 100;

  it("puts a name right of the frame, centered on it from top to bottom", () => {
    const box = boxAt([1, 0]);
    expect(box.left).toBeCloseTo(124);
    expect((box.top + box.bottom) / 2).toBeCloseTo(110);
  });

  it("keeps a name below or above the frame as far from it as on either side", () => {
    expect(boxAt([0, 1]).top).toBeCloseTo(124);
    expect(boxAt([0, -1]).bottom).toBeCloseTo(96);
  });

  it("leaves the name where the panel put it when that's clear of the frame", () => {
    const [x, y] = nameBesideFrame(frame, [-60, -30], width, size);
    expect([x, y - 2.5]).toEqual([50, 80]);
  });

  it("keeps the name clear of the frame in every direction as it turns", () => {
    for (let turn = 0; turn < 2 * Math.PI; turn += 0.1)
      expect(clear(boxAt([Math.cos(turn), Math.sin(turn)]))).toBe(true);
  });

  it("keeps a short name close to a tilted frame, rather than clear of the box around it", () => {
    const tilted: Point[] = [
      [110, 96],
      [124, 110],
      [110, 124],
      [96, 110],
    ];
    const boxAroundTilted: Point[] = [
      [96, 96],
      [124, 96],
      [124, 124],
      [96, 124],
    ];
    const away: Point = [Math.SQRT1_2, -Math.SQRT1_2];
    const fromMiddle = (frame: Point[]) => {
      const [x, y] = nameBesideFrame(frame, away, 10, size);
      return Math.hypot(x - 110, y - 110);
    };
    expect(fromMiddle(tilted)).toBeLessThan(fromMiddle(boxAroundTilted) - 5);
  });

  it("moves the name only a little as the frame turns a little", () => {
    const turnedBy = (angle: number): Point[] =>
      frame.map(([x, y]) => [
        110 + Math.cos(angle) * (x - 110) - Math.sin(angle) * (y - 110),
        110 + Math.sin(angle) * (x - 110) + Math.cos(angle) * (y - 110),
      ]);
    for (let angle = 0; angle < Math.PI / 2; angle += 0.05) {
      const [x0, y0] = nameBesideFrame(turnedBy(angle), [0, -1], width, size);
      const [x1, y1] = nameBesideFrame(
        turnedBy(angle + 0.05),
        [0, -1],
        width,
        size,
      );
      expect(Math.hypot(x1 - x0, y1 - y0)).toBeLessThan(2);
    }
  });

  it("moves the name only a little for a small turn", () => {
    const [x0, y0] = nameBesideFrame(frame, [1, -1], width, size);
    const [x1, y1] = nameBesideFrame(
      frame,
      [Math.cos(-0.8), Math.sin(-0.8)],
      width,
      size,
    );
    expect(Math.hypot(x1 - x0, y1 - y0)).toBeLessThan(10);
  });
});
