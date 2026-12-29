import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { roomToTurn } from "./room-to-turn";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("stays pulled back while the reader turns, then moves closer once they've let go", () => {
  const settled = vi.fn();
  const room = roomToTurn(settled);
  room.turning();
  expect(room.pullBack(0.3)).toBe(0.3);
  expect(room.pullBack(1)).toBe(1);
  expect(room.pullBack(0.2)).toBe(1);
  room.letGo();
  expect(room.pullBack(0.2)).toBe(1);
  vi.runAllTimers();
  expect(settled).toHaveBeenCalledOnce();
  expect(room.pullBack(0.2)).toBe(0.2);
});

it("stays pulled back between two swipes", () => {
  const settled = vi.fn();
  const room = roomToTurn(settled);
  room.turning();
  room.pullBack(1);
  room.letGo();
  vi.advanceTimersByTime(200);
  room.turning();
  vi.advanceTimersByTime(5000);
  expect(settled).not.toHaveBeenCalled();
  expect(room.pullBack(0.2)).toBe(1);
});

it("goes straight to a view the reader chooses", () => {
  const room = roomToTurn(() => {});
  room.turning();
  room.pullBack(1);
  room.settle();
  expect(room.pullBack(0)).toBe(0);
});
