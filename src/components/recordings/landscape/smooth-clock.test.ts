import { expect, it } from "vitest";
import { smoothClock } from "./smooth-clock";

const FRAME = 1000 / 240;

/** The times shown as the browser's count moves on by each step in turn, where 1 is one frame's worth. */
function follow(steps: number[]) {
  const timeAt = smoothClock();
  let heard = 5;
  let now = 1000;
  const times = [timeAt(heard, now, true)];
  for (const step of steps) {
    now += FRAME;
    heard += (step * FRAME) / 1000;
    times.push(timeAt(heard, now, true));
  }
  return { times, heard, now, timeAt };
}

it("moves evenly though the browser's count stops and then jumps", () => {
  const { times, heard } = follow(
    Array.from({ length: 480 }, (_, i) => [1, 1, 0, 2][i % 4]!),
  );
  for (let i = 1; i < times.length; i++) {
    const step = (times[i]! - times[i - 1]!) * 1000;
    expect(step / FRAME).toBeGreaterThan(0.95);
    expect(step / FRAME).toBeLessThan(1.05);
  }
  expect(Math.abs(times.at(-1)! - heard)).toBeLessThan(0.01);
});

it("waits with the sound when it stops to load, without going back", () => {
  const { times, heard } = follow(Array.from({ length: 200 }, () => 0));
  expect(times.at(-1)! - heard).toBeLessThanOrEqual(0.0301);
  expect(times).toEqual(times.toSorted((a, b) => a - b));
});

it("goes straight to a time the reader moves to", () => {
  const { timeAt, now } = follow([1, 1, 1]);
  expect(timeAt(40, now + FRAME, true)).toBe(40);
});

it("is exactly the browser's count while paused", () => {
  const { timeAt, now } = follow([1, 1, 1]);
  expect(timeAt(5.01, now + FRAME, false)).toBe(5.01);
  expect(timeAt(5.02, now + 5000, false)).toBe(5.02);
});
