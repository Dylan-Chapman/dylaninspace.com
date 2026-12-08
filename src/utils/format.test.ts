import { describe, expect, it } from "vitest";
import { dateRange, formatDate } from "./format";

const dates = (...days: string[]) => days.map((day) => new Date(day));

describe("a date", () => {
  it("is written as day, short month and year", () => {
    expect(formatDate(new Date("2026-12-02"))).toBe("02 Dec 2026");
  });

  it("stays on its day in UTC, whatever the time", () => {
    expect(formatDate(new Date("2026-12-02T23:30Z"))).toBe("02 Dec 2026");
    expect(formatDate(new Date("2026-12-02T00:30Z"))).toBe("02 Dec 2026");
  });
});

describe("a range of dates", () => {
  it.each([
    ["one date", ["2023-01-03"], "03 Jan 2023"],
    ["the same day twice", ["2023-01-03", "2023-01-03"], "03 Jan 2023"],
    ["days of one month", ["2023-01-03", "2023-01-10"], "03–10 Jan 2023"],
    ["two months", ["2023-01-28", "2023-02-04"], "28 Jan – 04 Feb 2023"],
    ["two years", ["2022-12-28", "2023-01-04"], "28 Dec 2022 – 04 Jan 2023"],
  ])("writes %s as briefly as reads clearly", (_, days, written) => {
    expect(dateRange(dates(...days))).toBe(written);
  });

  it("runs from the earliest date to the latest, in any order", () => {
    expect(
      dateRange(dates("2023-01-07", "2023-01-03", "2023-01-10", "2023-01-05")),
    ).toBe("03–10 Jan 2023");
  });
});
