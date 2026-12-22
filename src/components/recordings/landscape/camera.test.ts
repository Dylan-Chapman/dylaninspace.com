import { describe, expect, it } from "vitest";
import {
  cameraFor,
  closestTo,
  frontEdge,
  onScreen,
  frequencyNear,
  sizeFor,
  turnedBy,
  VIEWS,
} from "./camera";
import type { Point } from "./camera";

const PHONE = 375 / 500;
const DESKTOP = 1000 / 670;
const WIDE = 1920 / 620;

function look(view: keyof typeof VIEWS, aspect: number) {
  const size = sizeFor(aspect);
  const camera = cameraFor(VIEWS[view], aspect, size);
  return ([x, y, z]: Point) =>
    onScreen(camera, [x * size[0], y * size[1], z * size[2]]);
}

describe.each([
  ["a phone", PHONE],
  ["a desktop", DESKTOP],
  ["a wide screen", WIDE],
])("the landscape on %s", (_, aspect) => {
  it.each(["front", "side", "above"] as const)(
    "is all in view from the %s",
    (view) => {
      const place = look(view, aspect);
      for (const x of [-1, 1]) {
        for (const y of [0, 1]) {
          for (const z of [-1, 1]) {
            const { left, top } = place([x, y, z]);
            expect(left).toBeGreaterThan(0);
            expect(left).toBeLessThan(1);
            expect(top).toBeGreaterThan(0);
            expect(top).toBeLessThan(1);
          }
        }
      }
    },
  );

  it("has a level front edge that nearly fills the width", () => {
    const place = look("front", aspect);
    const low = place([-1, 0, 1]);
    const high = place([1, 0, 1]);
    expect(high.left - low.left).toBeGreaterThan(0.85);
    expect(high.top).toBeCloseTo(low.top);
  });

  it("rests just above the bottom of the view", () => {
    const { top } = look("front", aspect)([0, 0, 1]);
    expect(top).toBeGreaterThan(0.9);
    expect(top).toBeLessThan(0.95);
  });
});

it("reads like a flat spectrogram from above, with later to the right and higher frequencies up", () => {
  const place = look("above", DESKTOP);
  expect(place([0, 0, 1]).left).toBeGreaterThan(place([0, 0, -1]).left);
  expect(place([1, 0, 0]).top).toBeLessThan(place([-1, 0, 0]).top);
});

it("can't be tilted past overhead or below the ground", () => {
  expect(turnedBy(VIEWS.front, { turn: 0, tilt: 9 }).tilt).toBe(
    VIEWS.above.tilt,
  );
  expect(turnedBy(VIEWS.front, { turn: 0, tilt: -9 }).tilt).toBeGreaterThan(0);
});

it.each(["front", "side", "above"] as const)(
  "finds the frequency under a place on the front edge, seen from the %s",
  (view) => {
    const [width, height] = [1000, 640];
    const size = sizeFor(width / height);
    const camera = cameraFor(VIEWS[view], width / height, size);
    for (const frequency of [0, 0.3, 1]) {
      const { left, top } = frontEdge(camera, size, frequency);
      const place = { x: left * width, y: top * height, width, height };
      expect(frequencyNear(camera, size, place)).toBeCloseTo(frequency, 2);
    }
  },
);

it("goes the short way to a view, however many times it was turned around", () => {
  const degrees = (turn: number) => ({ turn: (turn * Math.PI) / 180, tilt: 1 });
  const from = (turn: number) =>
    (closestTo(degrees(0), degrees(turn)).turn * 180) / Math.PI;
  expect(from(100)).toBeCloseTo(100);
  expect(from(3 * 360 + 20)).toBeCloseTo(20);
  expect(from(-350)).toBeCloseTo(10);
});
