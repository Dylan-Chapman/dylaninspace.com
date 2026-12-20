import { describe, expect, it } from "vitest";
import { data, outline, photograph, star } from "./layers-for-tests";
import { axisMarkup } from "./side-axis";
import {
  AREA,
  seenFrom,
  sideDrawingData,
  type SideDrawingData,
} from "./side-data";
import { dashedLines } from "./side-markup";

const axis = (drawn: SideDrawingData, turn: number, marks: number) => {
  const { point } = seenFrom(drawn, turn);
  return axisMarkup(
    drawn,
    point,
    { names: 12.5, marks },
    dashedLines(drawn, point),
  );
};

describe("axisMarkup", () => {
  it("numbers every mark when all the numbers fit, and only the named ones when they don't", () => {
    const far = sideDrawingData(
      {
        objects: [
          { name: "Pinwheel Galaxy", distance: 2.1e7, outline },
          { name: "NGC 5422", distance: 1e8, outline },
          { name: "M1", distance: 6500, outline },
        ],
        behind: [],
        stars: [star(60)],
      },
      photograph,
    );
    const numbers = (marks: number) =>
      axis(far, 35, marks).match(/<text x="[\d.]+" y="[\d.]+">[^<]+/g)!.length;
    expect(far.marks.some(({ named }) => !named)).toBe(true);
    expect(numbers(6)).toBe(far.marks.length);
    expect(numbers(14)).toBe(far.marks.filter(({ named }) => named).length);
  });

  it("keeps the last mark and its unit inside the drawing, even in large type", () => {
    const marks = 18;
    const left = Number(
      axis(data, 0, marks).match(/<text x="([\d.-]+)"[^>]*>[^<]*<tspan/)![1],
    );
    const unitWidth = "light-years".length * 0.6 * marks;
    expect(left + unitWidth).toBeLessThanOrEqual(AREA.width);
  });
});
