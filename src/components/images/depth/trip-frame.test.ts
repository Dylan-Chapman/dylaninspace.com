import { describe, expect, it } from "vitest";
import { boundsOf, boxOf, type Point } from "@/utils/sky/chart";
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
  const size = 10;
  const boxAt = (at: Point, anchor: "start" | "middle" | "end") =>
    boxOf({ x: at[0], y: at[1], text: "Rosette Nebula", anchor }, size);

  it("puts a name right of the frame, centered on it from top to bottom", () => {
    const box = boxAt(nameBesideFrame(frame, [1, 0], size), "start");
    expect(box.left).toBeGreaterThan(120);
    expect((box.top + box.bottom) / 2).toBeCloseTo(110);
  });

  it("puts a name below or above the frame clear of it, as far as on either side", () => {
    const below = boxAt(nameBesideFrame(frame, [0, 1], size), "middle");
    const above = boxAt(nameBesideFrame(frame, [0, -1], size), "middle");
    expect(below.top - 120).toBeCloseTo(100 - above.bottom);
    expect(below.top).toBeGreaterThan(120);
  });

  it("puts a corner name beyond the frame's corner, not over it", () => {
    const box = boxAt(nameBesideFrame(frame, [-1, -1], size), "end");
    const { left, top } = boundsOf(frame);
    expect(box.right).toBeLessThan(left);
    expect(box.bottom).toBeLessThan(top);
  });
});
