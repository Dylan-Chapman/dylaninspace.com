import { describe, expect, it } from "vitest";
import {
  describeLightGathered,
  durationInWords,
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

describe("how long the camera gathered light, in words", () => {
  it.each([
    [1, "one second"],
    [45, "45 seconds"],
    [600, "ten minutes"],
    [1230, "about 21 minutes"],
    [6 * 3600, "six hours"],
    [72_720, "about 20 hours"],
  ])("writes %i seconds as %s", (seconds, words) => {
    expect(durationInWords(seconds)).toBe(words);
  });
});

describe("comparing it with the eye", () => {
  it.each([
    [0.5, undefined],
    [1, "about ten times"],
    [30, "about 300 times"],
    [44, "about 400 times"],
    [600, "thousands of times"],
    [3600, "tens of thousands of times"],
    [72_720, "hundreds of thousands of times"],
    [100 * 3600, "millions of times"],
  ])("puts %s seconds at %s as long", (seconds, words) => {
    expect(timesAsLongAsTheEye(seconds)).toBe(words);
  });
});

describe("the sentence that opens the observation log", () => {
  it("says how long, over how many nights, and how that compares with the eye", () => {
    expect(describeLightGathered(72_720, 6)).toMatchInlineSnapshot(
      `"The camera gathered light for about 20 hours over six nights. Your eye gathers light for about a tenth of a second at a time, so that’s hundreds of thousands of times as long."`,
    );
  });

  it("says when it was all one night", () => {
    expect(describeLightGathered(3600, 1)).toContain("in one night");
  });

  it("leaves out the nights when they aren't known", () => {
    expect(describeLightGathered(3600, 0)).not.toContain("night");
  });

  it("leaves out the eye for an exposure under a second", () => {
    expect(describeLightGathered(0.5, 1)).not.toContain("eye");
  });
});
