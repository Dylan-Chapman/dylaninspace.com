import { describe, expect, it } from "vitest";
import { ALL_PITCHES, isAllPitches, isInRange, movedEnd } from "./pitch-range";

describe("moving an end of the pitch range", () => {
  it("leaves the other end where it is", () => {
    expect(movedEnd(ALL_PITCHES, "low", 0.3)).toEqual({ low: 0.3, high: 1 });
    expect(movedEnd(ALL_PITCHES, "high", 0.7)).toEqual({ low: 0, high: 0.7 });
  });

  it("stops at the edges of the landscape", () => {
    expect(movedEnd(ALL_PITCHES, "low", -0.2)).toEqual(ALL_PITCHES);
    expect(movedEnd(ALL_PITCHES, "high", 1.2)).toEqual(ALL_PITCHES);
  });

  it("stops short of the other end", () => {
    const range = { low: 0.4, high: 0.6 };
    expect(movedEnd(range, "low", 0.9).low).toBeLessThan(range.high);
    expect(movedEnd(range, "high", 0.1).high).toBeGreaterThan(range.low);
  });
});

it("is all the pitches only with both ends at the edges", () => {
  expect(isAllPitches(ALL_PITCHES)).toBe(true);
  expect(isAllPitches({ low: 0.01, high: 1 })).toBe(false);
  expect(isAllPitches({ low: 0, high: 0.99 })).toBe(false);
});

it("holds the pitches between its ends", () => {
  const range = { low: 0.4, high: 0.6 };
  expect([0.3, 0.5, 0.7].map((pitch) => isInRange(range, pitch))).toEqual([
    false,
    true,
    false,
  ]);
});
