import { expect, it } from "vitest";
import { scrollTakeover } from "./scroll-takeover";

it("always moves the reader without a flight", () => {
  const moves = scrollTakeover();
  expect(moves(1, 0, false)).toBe(true);
});

it("ignores one turn of the wheel during a flight, and moves on a second soon after", () => {
  const moves = scrollTakeover();
  expect(moves(100, 0, true)).toBe(false);
  expect(moves(100, 300, true)).toBe(true);
});

it("ignores one turn on a mouse that scrolls far with each", () => {
  expect(scrollTakeover()(400, 0, true)).toBe(false);
});

it("forgets a turn after a while", () => {
  const moves = scrollTakeover();
  moves(100, 0, true);
  expect(moves(100, 2000, true)).toBe(false);
});

it("moves once a trackpad's small steps add up to more than a turn", () => {
  const moves = scrollTakeover();
  const moved = Array.from({ length: 10 }, (_, i) => moves(20, i * 16, true));
  expect(moved.indexOf(true)).toBe(6);
});

it("ignores what's left of a scroll that began before the flight, but not a new one", () => {
  const moves = scrollTakeover();
  moves(60, 0, false);
  for (let time = 16; time < 800; time += 16)
    expect(moves(60, time, true)).toBe(false);
  expect(moves(100, 1100, true)).toBe(false);
  expect(moves(100, 1300, true)).toBe(true);
});
