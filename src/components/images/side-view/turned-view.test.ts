import { describe, expect, it } from "vitest";
import {
  ellipseOnLayer,
  TURNS,
  turnedView,
  UPRIGHT_TURNS,
  UPRIGHT_USUAL_TURN,
} from "./turned-view";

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
  "a drawing on an axis that's %s",
  (kind) => {
    const { point, layer } = turnedView({ ...photograph, kind });

    it("draws a layer farther along the axis up and to the right", () => {
      const [nearX, nearY] = point(1000, 750, 0.2);
      const [farX, farY] = point(1000, 750, 0.8);
      expect(farX).toBeGreaterThan(nearX);
      expect(farY).toBeLessThan(nearY);
    });

    it.each([TURNS.least, 35, TURNS.most])(
      "fits the nearest and farthest layers inside the padding, seen %s degrees to the side",
      (turn) => {
        const { point } = turnedView({ ...photograph, kind, turn });
        for (const at of [0, 1])
          for (const [x, y] of corners) {
            const [left, top] = point(x, y, at);
            expect(left).toBeGreaterThanOrEqual(9.999);
            expect(left).toBeLessThanOrEqual(610.001);
            expect(top).toBeGreaterThanOrEqual(19.999);
            expect(top).toBeLessThanOrEqual(320.001);
          }
      },
    );

    it("turns around the middle of the axis, which stays put from side to side", () => {
      const middle = (turn: number) =>
        turnedView({ ...photograph, kind, turn }).point(1000, 750, 0.5);
      expect(middle(10)[0]).toBeCloseTo(middle(70)[0]);
    });

    it.each([TURNS.least, 35, TURNS.most])(
      "centers the drawing on its own height, seen %s degrees to the side",
      (turn) => {
        const { point } = turnedView({ ...photograph, kind, turn });
        const tops = [0, 1].flatMap((at) =>
          corners.map(([x, y]) => point(x, y, at)[1]),
        );
        const above = Math.min(...tops) - area.padding.top;
        const below = area.height - area.padding.bottom - Math.max(...tops);
        expect(above).toBeCloseTo(below);
      },
    );

    it("keeps the drawing the same size as it turns", () => {
      const height = (turn: number) => {
        const { point } = turnedView({ ...photograph, kind, turn });
        return point(1000, 1500, 1)[1] - point(1000, 0, 1)[1];
      };
      expect(height(10)).toBeCloseTo(height(70));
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

it.each(["even", "powers"] as const)(
  "grows the layers from a point at Earth on an axis that's %s, as the view from Earth does",
  (kind) => {
    expect(width(kind, 0)).toBeCloseTo(0);
    expect(width(kind, 1)).toBeCloseTo(2 * width(kind, 0.5));
  },
);

it("keeps each pixel of the photograph on a straight line from Earth", () => {
  const { point } = turnedView({ ...photograph, kind: "powers" });
  const [earthX, earthY] = point(300, 200, 0);
  const [nearX, nearY] = point(300, 200, 0.3);
  const [farX, farY] = point(300, 200, 0.9);
  expect((farY - earthY) / (farX - earthX)).toBeCloseTo(
    (nearY - earthY) / (nearX - earthX),
  );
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

describe("an upright drawing", () => {
  const upright = {
    ...photograph,
    kind: "even" as const,
    area: { ...area, height: 1000, upright: true },
  };

  it("climbs from Earth at the bottom, leaning clearly away from the farthest layer's upright edge as it opens", () => {
    const { point } = turnedView({ ...upright, turn: UPRIGHT_USUAL_TURN });
    const [earthX, earthY] = point(0, 1500, 0);
    const [farX, farY] = point(0, 1500, 1);
    expect(earthY - farY).toBeGreaterThan(200);
    expect(Math.abs(farX - earthX)).toBeGreaterThan(0.3 * (earthY - farY));
  });

  it.each([UPRIGHT_TURNS.least, 0, UPRIGHT_TURNS.most])(
    "stays inside the padding and centered from side to side, seen from %s degrees",
    (turn) => {
      const { point } = turnedView({ ...upright, turn });
      const spots = [0, 1].flatMap((at) =>
        corners.map(([x, y]) => point(x, y, at)),
      );
      const xs = spots.map(([x]) => x);
      const ys = spots.map(([, y]) => y);
      expect(Math.min(...xs)).toBeGreaterThanOrEqual(9.999);
      expect(Math.max(...xs)).toBeLessThanOrEqual(610.001);
      expect(Math.min(...ys)).toBeGreaterThanOrEqual(19.999);
      expect(Math.max(...ys)).toBeLessThanOrEqual(960.001);
      expect(Math.min(...xs) - 10).toBeCloseTo(610 - Math.max(...xs));
    },
  );
});

describe("ellipseOnLayer", () => {
  const pointAt = (turn: number) =>
    turnedView({ ...photograph, kind: "even", turn }).point;

  it("draws an outline narrower as the drawing turns, keeping its height", () => {
    const outline = { x: 700, y: 600, rx: 60, ry: 60, rotation: 0 };
    const straightOn = ellipseOnLayer(outline, 0.5, pointAt(0));
    const turned = ellipseOnLayer(outline, 0.5, pointAt(60));
    expect(straightOn.ry / straightOn.rx).toBeGreaterThan(0.9);
    expect(turned.ry / turned.rx).toBeLessThan(0.7);
    expect(turned.rx).toBeCloseTo(straightOn.rx, 0);
  });

  it("keeps an outline's long side pointing where it does on the photograph, seen straight on", () => {
    const outline = { x: 700, y: 600, rx: 60, ry: 20, rotation: 30 };
    const { rotation } = ellipseOnLayer(outline, 0.5, pointAt(0));
    expect(Math.abs(rotation)).toBeCloseTo(30, -1);
  });
});
