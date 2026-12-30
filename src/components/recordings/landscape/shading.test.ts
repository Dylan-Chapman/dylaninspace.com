import { expect, it } from "vitest";
import { VIEWS } from "./camera";
import { thickestHaze, wayToLamp, wayToReader } from "./shading";

const flatDot = (a: number[], b: number[]) => a[0] * b[0] + a[2] * b[2];

it("keeps the lamp in the same place around the reader as the landscape turns", () => {
  const { tilt } = VIEWS.front;
  const lampSeenFrom = (turn: number) =>
    flatDot(wayToLamp({ turn, tilt }), wayToReader({ turn, tilt }));
  expect(lampSeenFrom(1)).toBeCloseTo(lampSeenFrom(0));
});

it("points straight up to a reader overhead", () => {
  const [x, y, z] = wayToReader({ turn: 0.4, tilt: Math.PI / 2 });
  expect([x, z].map(Math.abs)).toEqual([expect.closeTo(0), expect.closeTo(0)]);
  expect(y).toBe(1);
});

it("keeps nearly all the haze from the front and has none from overhead", () => {
  expect(thickestHaze(0.75, VIEWS.front)).toBeGreaterThan(0.7);
  expect(thickestHaze(0.75, { turn: 0.4, tilt: Math.PI / 2 })).toBeCloseTo(0);
});
