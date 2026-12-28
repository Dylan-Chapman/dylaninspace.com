import { expect, it } from "vitest";
import { isAtEnd } from "./recording-end";

const paused = { ended: false, paused: true, duration: 60.056 };

it("is at the end when a paused recording is moved as far as the timeline goes", () => {
  expect(isAtEnd({ ...paused, currentTime: 60 }, 60)).toBe(true);
  expect(isAtEnd({ ...paused, currentTime: 59.5 }, 60)).toBe(false);
});

it("is at the end of a file slightly shorter than the timeline", () => {
  const shorter = { ...paused, duration: 59.95, currentTime: 59.95 };
  expect(isAtEnd(shorter, 60)).toBe(true);
});

it("lets a recording that's playing reach its own end", () => {
  const playing = { ...paused, paused: false, currentTime: 60.02 };
  expect(isAtEnd(playing, 60)).toBe(false);
  expect(isAtEnd({ ...playing, ended: true }, 60)).toBe(true);
});

it("isn't at the end before the browser knows the length", () => {
  const loading = { ...paused, duration: NaN, currentTime: 0 };
  expect(isAtEnd(loading, 60)).toBe(false);
});
