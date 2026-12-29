import { expect, it } from "vitest";
import { sprung, type Spring } from "./spring";

const START = { at: 0, speed: 0 };

function after(ms: number, frame = 10, from: Spring = START, goal = 1) {
  let spring = from;
  for (let time = 0; time < ms; time += frame)
    spring = sprung(spring, goal, frame);
  return spring;
}

it("starts gently, then picks up speed", () => {
  const first = after(50).at;
  const second = after(100).at - first;
  expect(second).toBeGreaterThan(2 * first);
});

it("goes as far on a screen that redraws twice as often", () => {
  expect(after(300, 5).at).toBeCloseTo(after(300, 10).at);
});

it("arrives and stops", () => {
  expect(after(4000)).toEqual({ at: 1, speed: 0 });
});

it("slows down before it turns back", () => {
  const closingIn = after(200);
  const turningBack = sprung(closingIn, 0, 10);
  expect(turningBack.speed).toBeGreaterThan(0);
  expect(turningBack.speed).toBeLessThan(closingIn.speed);
  expect(after(4000, 10, closingIn, 0)).toEqual(START);
});

it("goes straight there for a reader who prefers less motion", () => {
  expect(sprung(START, 1, Infinity)).toEqual({ at: 1, speed: 0 });
});
