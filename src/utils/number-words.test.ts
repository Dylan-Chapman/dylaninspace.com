import { describe, expect, it } from "vitest";
import { countInWords } from "./number-words";

describe("counts in words", () => {
  it.each([
    [1, "one"],
    [6, "six"],
    [10, "ten"],
    [11, "11"],
    [20, "20"],
    [1500, "1,500"],
  ])("writes %i as %s", (count, words) => {
    expect(countInWords(count)).toBe(words);
  });
});
