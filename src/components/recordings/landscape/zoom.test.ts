import { expect, it } from "vitest";
import { WHOLE, zoomed, type Zoom } from "./zoom";

function after(ms: number, frame = 10, from: Zoom = WHOLE, goal = 1) {
  let zoom = from;
  for (let time = 0; time < ms; time += frame) zoom = zoomed(zoom, goal, frame);
  return zoom;
}

it("starts gently, then picks up speed", () => {
  const first = after(50).running;
  const second = after(100).running - first;
  expect(second).toBeGreaterThan(2 * first);
});

it("goes as far on a screen that redraws twice as often", () => {
  expect(after(300, 5).running).toBeCloseTo(after(300, 10).running);
});

it("arrives and stops", () => {
  expect(after(4000)).toEqual({ running: 1, speed: 0 });
});

it("slows down before it turns back", () => {
  const closingIn = after(200);
  const turningBack = zoomed(closingIn, 0, 10);
  expect(turningBack.speed).toBeGreaterThan(0);
  expect(turningBack.speed).toBeLessThan(closingIn.speed);
  expect(after(4000, 10, closingIn, 0)).toEqual(WHOLE);
});

it("goes straight there for a reader who prefers less motion", () => {
  expect(zoomed(WHOLE, 1, Infinity)).toEqual({ running: 1, speed: 0 });
});
