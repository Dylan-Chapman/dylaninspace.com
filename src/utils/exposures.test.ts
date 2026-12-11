import { describe, expect, it } from "vitest";
import {
  comparedWithTheEye,
  formatDuration,
  parseExposure,
  timesAsLongAsTheEye,
  totalSeconds,
} from "./exposures";

describe("reading exposures", () => {
  it.each([
    ["33x10m", 33, 600],
    ["44x90s", 44, 90],
    ["12 × 5 min", 12, 300],
    ["3x1.5h", 3, 5400],
    ["10X30S", 10, 30],
    ["  20x2m  ", 20, 120],
  ])("reads %s as %i frames of %i seconds", (text, frames, seconds) => {
    expect(parseExposure(text)).toEqual({ frames, seconds });
  });

  it.each(["10m", "x10m", "33x10", "33x10d", "33x10m of Ha", "about 5 h"])(
    "reads nothing from %s",
    (text) => {
      expect(parseExposure(text)).toBeUndefined();
    },
  );
});

describe("adding up exposures", () => {
  it("adds up how long frames of several lengths took", () => {
    const sets = ["18x10m", "38x15m"].map((text) => parseExposure(text)!);
    expect(totalSeconds(sets)).toBe((12 * 60 + 30) * 60);
  });
});

describe("writing a length of time", () => {
  it.each([
    [45, "45 s"],
    [90, "90 s"],
    [120, "2 min"],
    [600, "10 min"],
    [630, "11 min"],
    [3600, "1 h"],
    [33 * 600, "5 h 30 min"],
  ])("writes %i seconds as %s", (seconds, written) => {
    expect(formatDuration(seconds)).toBe(written);
  });
});

describe("comparing it with the eye", () => {
  it.each([
    [0.5, undefined],
    [1, "about ten times"],
    [30, "about 300 times"],
    [44, "about 400 times"],
    [600, "about 6,000 times"],
    [3600, "about 40,000 times"],
    [72_720, "about 700,000 times"],
    [96_000, "about a million times"],
    [117_600, "about a million times"],
    [180_000, "about two million times"],
    [100 * 3600, "about four million times"],
  ])("puts %s seconds at %s as long", (seconds, words) => {
    expect(timesAsLongAsTheEye(seconds)).toBe(words);
  });
});

describe("the sentence under the total exposure", () => {
  it("says how many times as long as the eye it is", () => {
    expect(comparedWithTheEye(72_720)).toMatchInlineSnapshot(
      `"That’s about 700,000 times longer than the tenth of a second over which your eye normally gathers light."`,
    );
  });

  it("is left out for an exposure under a second", () => {
    expect(comparedWithTheEye(0.5)).toBeUndefined();
  });
});
