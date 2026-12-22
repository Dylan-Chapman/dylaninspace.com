import { describe, expect, it } from "vitest";
import {
  ALL_FREQUENCIES,
  isAllFrequencies,
  isInRange,
  movedEnd,
} from "./frequency-range";

describe("moving an end of the frequency range", () => {
  it("leaves the other end where it is", () => {
    expect(movedEnd(ALL_FREQUENCIES, "low", 0.3)).toEqual({
      low: 0.3,
      high: 1,
    });
    expect(movedEnd(ALL_FREQUENCIES, "high", 0.7)).toEqual({
      low: 0,
      high: 0.7,
    });
  });

  it("stops at the edges of the landscape", () => {
    expect(movedEnd(ALL_FREQUENCIES, "low", -0.2)).toEqual(ALL_FREQUENCIES);
    expect(movedEnd(ALL_FREQUENCIES, "high", 1.2)).toEqual(ALL_FREQUENCIES);
  });

  it("stops short of the other end", () => {
    const range = { low: 0.4, high: 0.6 };
    expect(movedEnd(range, "low", 0.9).low).toBeLessThan(range.high);
    expect(movedEnd(range, "high", 0.1).high).toBeGreaterThan(range.low);
  });
});

it("is all the frequencies only with both ends at the edges", () => {
  expect(isAllFrequencies(ALL_FREQUENCIES)).toBe(true);
  expect(isAllFrequencies({ low: 0.01, high: 1 })).toBe(false);
  expect(isAllFrequencies({ low: 0, high: 0.99 })).toBe(false);
});

it("holds the frequencies between its ends", () => {
  const range = { low: 0.4, high: 0.6 };
  expect(
    [0.3, 0.5, 0.7].map((frequency) => isInRange(range, frequency)),
  ).toEqual([false, true, false]);
});
