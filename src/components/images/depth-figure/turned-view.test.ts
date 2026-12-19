import { describe, expect, it } from "vitest";
import { turnedView } from "./turned-view";

const area = {
  width: 640,
  height: 360,
  padding: { top: 20, right: 30, bottom: 40, left: 10 },
};
const photograph = { width: 2000, height: 1500, angle: 0.077, area };
const corners = [
  [0, 0],
  [2000, 0],
  [0, 1500],
  [2000, 1500],
];

describe.each(["even", "powers"] as const)(
  "a figure on an axis that's %s",
  (kind) => {
    const { point, layer } = turnedView({ ...photograph, kind });

    it("draws a layer farther along the axis up and to the right", () => {
      const [nearX, nearY] = point(1000, 750, 0.2);
      const [farX, farY] = point(1000, 750, 0.8);
      expect(farX).toBeGreaterThan(nearX);
      expect(farY).toBeLessThan(nearY);
    });

    it("fits the nearest and farthest layers inside the padding", () => {
      for (const at of [0, 1])
        for (const [x, y] of corners) {
          const [left, top] = point(x, y, at);
          expect(left).toBeGreaterThanOrEqual(9.999);
          expect(left).toBeLessThanOrEqual(610.001);
          expect(top).toBeGreaterThanOrEqual(19.999);
          expect(top).toBeLessThanOrEqual(320.001);
        }
    });

    it("places the photograph on a layer where its pixels fall", () => {
      const [a, b, c, d, e, f] = layer(0.6)
        .slice("matrix(".length, -1)
        .split(" ")
        .map(Number);
      const [x, y] = point(1500, 400, 0.6);
      expect(a * 1500 + c * 400 + e).toBeCloseTo(x);
      expect(b * 1500 + d * 400 + f).toBeCloseTo(y);
    });
  },
);

const width = (kind: "even" | "powers", at: number) => {
  const { point } = turnedView({ ...photograph, kind });
  return point(2000, 750, at)[0] - point(0, 750, at)[0];
};

it("grows the layers from a point at Earth on an even axis, as the view from Earth does", () => {
  expect(width("even", 0)).toBeCloseTo(0);
  expect(width("even", 1)).toBeCloseTo(2 * width("even", 0.5));
});

it("draws every layer the same size on an axis in powers of ten", () => {
  expect(width("powers", 0)).toBeCloseTo(width("powers", 1));
});

it("narrows each layer and spreads them farther apart as the view turns farther to the side", () => {
  const spread = (turn: number) => {
    const { point } = turnedView({ ...photograph, kind: "powers", turn });
    const [left] = point(0, 750, 0.5);
    const [right] = point(2000, 750, 0.5);
    const [far] = point(1000, 750, 1);
    const [near] = point(1000, 750, 0);
    return (right - left) / (far - near);
  };
  expect(spread(40)).toBeLessThan(spread(20));
});
