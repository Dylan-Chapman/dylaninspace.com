import { describe, expect, it } from "vitest";
import { clockTime, dateRange, formatDate, formatFrequency } from "./format";

const dates = (...days: string[]) => days.map((day) => new Date(day));

describe("a date", () => {
  it("is written as short month, day and year, the American way", () => {
    expect(formatDate(new Date("2026-12-02"))).toBe("Dec 2, 2026");
  });

  it("stays on its day in UTC, whatever the time", () => {
    expect(formatDate(new Date("2026-12-02T23:30Z"))).toBe("Dec 2, 2026");
    expect(formatDate(new Date("2026-12-02T00:30Z"))).toBe("Dec 2, 2026");
  });
});

it.each([
  [0, "0:00"],
  [4.9, "0:04"],
  [65, "1:05"],
  [600, "10:00"],
])("%d seconds is %s on a clock", (seconds, clock) => {
  expect(clockTime(seconds)).toBe(clock);
});

it.each([
  [52, "50 Hz"],
  [848, "850 Hz"],
  [997, "1.0 kHz"],
  [2430, "2.4 kHz"],
  [9960, "10 kHz"],
  [16_000, "16 kHz"],
])("writes a frequency of %s hertz as %s", (hertz, written) => {
  expect(formatFrequency(hertz)).toBe(written);
});

describe("a range of dates", () => {
  it.each([
    ["one date", ["2023-01-03"], "Jan 3, 2023"],
    ["the same day twice", ["2023-01-03", "2023-01-03"], "Jan 3, 2023"],
    ["days of one month", ["2023-01-03", "2023-01-10"], "Jan 3–10, 2023"],
    ["two months", ["2023-01-28", "2023-02-04"], "Jan 28 – Feb 4, 2023"],
    ["two years", ["2022-12-28", "2023-01-04"], "Dec 28, 2022 – Jan 4, 2023"],
  ])("writes %s as briefly as reads clearly", (_, days, written) => {
    expect(dateRange(dates(...days))).toBe(written);
  });

  it("runs from the earliest date to the latest, in any order", () => {
    expect(
      dateRange(dates("2023-01-07", "2023-01-03", "2023-01-10", "2023-01-05")),
    ).toBe("Jan 3–10, 2023");
  });
});
