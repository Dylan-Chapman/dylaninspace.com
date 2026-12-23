import { expect, it } from "vitest";
import { outlineAround } from "./outline-around";

it("reaches the farthest edges of every object", () => {
  expect(
    outlineAround([
      { x: 100, y: 100, rx: 50, ry: 20, rotation: 0 },
      { x: 300, y: 200, rx: 100, ry: 40, rotation: 0 },
    ]),
  ).toEqual({ x: 225, y: 160, rx: 175, ry: 80, rotation: 0 });
});

it("goes by how far a turned object reaches across and down", () => {
  const around = outlineAround([
    { x: 100, y: 100, rx: 50, ry: 20, rotation: 90 },
  ]);
  expect(around.rx).toBeCloseTo(20);
  expect(around.ry).toBeCloseTo(50);
});
