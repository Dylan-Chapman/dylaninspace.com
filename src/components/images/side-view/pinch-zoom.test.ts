import { expect, it } from "vitest";
import { pinched } from "./pinch-zoom";

const start: [{ x: number; y: number }, { x: number; y: number }] = [
  { x: 100, y: 200 },
  { x: 200, y: 200 },
];

it("keeps what was between the fingers between them as they spread and move", () => {
  const { scale, x, y } = pinched(start, [
    { x: 80, y: 260 },
    { x: 280, y: 260 },
  ]);
  expect(scale).toBeCloseTo(2);
  expect(150 * scale + x).toBeCloseTo(180);
  expect(200 * scale + y).toBeCloseTo(260);
});

it("never draws it smaller than it was, or more than four times as large", () => {
  const spreadTo = (width: number) =>
    pinched(start, [
      { x: 150 - width / 2, y: 200 },
      { x: 150 + width / 2, y: 200 },
    ]).scale;
  expect(spreadTo(20)).toBe(1);
  expect(spreadTo(900)).toBe(4);
});
