import { describe, expect, it } from "vitest";
import { lightArrival, whenGathered } from "./light-arrival";

const night = (date: string) => new Date(`${date}T00:00:00Z`);

describe("when a photograph's light left and was gathered", () => {
  it("says how long ago the light left, in years for its light-years", () => {
    expect(lightArrival(4600, [night("2023-01-08"), night("2023-01-10")])).toBe(
      "Left 4,600 years ago, gathered over two nights in my backyard in January 2023",
    );
    expect(lightArrival(21_000_000, [night("2024-04-02")])).toBe(
      "Left 21 million years ago, gathered in my backyard on the night of April 2, 2024",
    );
  });

  it("counts the nights in words, in any order", () => {
    expect(
      whenGathered([
        night("2023-01-16"),
        night("2023-01-08"),
        night("2023-01-09"),
        night("2023-01-10"),
        night("2023-01-13"),
        night("2023-01-14"),
      ]),
    ).toBe("gathered over six nights in my backyard in January 2023");
  });

  it("names the year once for months in the same year", () => {
    expect(whenGathered([night("2022-10-28"), night("2022-11-02")])).toBe(
      "gathered over two nights in my backyard between October and November 2022",
    );
  });

  it("names both years for nights across New Year", () => {
    expect(whenGathered([night("2022-12-30"), night("2023-01-02")])).toBe(
      "gathered over two nights in my backyard between December 2022 and January 2023",
    );
  });
});
