import { describe, expect, it } from "vitest";
import { formatDuration, parseExposure, totalSeconds } from "./exposures";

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
