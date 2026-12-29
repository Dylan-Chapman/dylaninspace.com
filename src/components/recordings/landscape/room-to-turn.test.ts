import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { roomToTurn } from "./room-to-turn";

const FRAME = 10;

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function start() {
  const settled = vi.fn();
  const room = roomToTurn(settled);
  const after = (ms: number, needed: number) => {
    let { pullBack } = room.pullBack(needed, 0);
    for (let time = 0; time < ms; time += FRAME)
      ({ pullBack } = room.pullBack(needed, FRAME));
    return pullBack;
  };
  return { room, settled, after };
}

it("keeps up as the reader turns, so no corner leaves the screen", () => {
  const { room } = start();
  room.hold();
  for (let needed = 0; needed <= 1; needed += 0.05)
    expect(room.pullBack(needed, FRAME).pullBack).toBeCloseTo(needed);
});

it("moves closer only once the reader has let go", () => {
  const { room, settled, after } = start();
  room.hold();
  after(500, 1);
  expect(after(500, 0.2)).toBe(1);
  room.letGo();
  expect(after(500, 0.2)).toBe(1);
  vi.runAllTimers();
  expect(settled).toHaveBeenCalledOnce();
  expect(after(4000, 0.2)).toBe(0.2);
});

it("stays put when the reader presses again after a swipe and holds still", () => {
  const { room, settled, after } = start();
  room.hold();
  after(500, 1);
  room.letGo();
  vi.advanceTimersByTime(200);
  room.hold();
  vi.advanceTimersByTime(5000);
  expect(settled).not.toHaveBeenCalled();
  expect(after(500, 0.2)).toBe(1);
});

it("stops where it is when the reader grabs the landscape as it moves closer", () => {
  const { room, after } = start();
  room.hold();
  after(500, 1);
  room.settle();
  const grabbedAt = after(300, 0);
  expect(grabbedAt).toBeGreaterThan(0);
  expect(grabbedAt).toBeLessThan(1);
  room.hold();
  expect(after(500, 0)).toBe(grabbedAt);
});

it("goes straight there for a reader who prefers less motion", () => {
  const { room } = start();
  const there = { pullBack: 0.7, hasFartherToGo: false };
  expect(room.pullBack(0.7, Infinity)).toEqual(there);
  expect(room.pullBack(0, Infinity).pullBack).toBe(0);
});
