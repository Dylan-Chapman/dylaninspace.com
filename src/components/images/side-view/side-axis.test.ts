import { describe, expect, it } from "vitest";
import { data, outline, photograph, star } from "./layers-for-tests";
import { axisMarkup, axisNumbers } from "./side-axis";
import {
  AREA,
  seenFrom,
  sideDrawingData,
  uprightArea,
  type SideDrawingData,
} from "./side-data";
import { dashedLines } from "./side-markup";

const axis = (drawn: SideDrawingData, turn: number, marks: number) => {
  const { point } = seenFrom(drawn, turn);
  return axisMarkup(
    drawn,
    point,
    { names: 12.5, marks, line: 0.75 },
    dashedLines(drawn, point),
  );
};

describe("axisNumbers", () => {
  it("puts an upright drawing's numbers to the left of its axis, and only the unit above the last runs past it", () => {
    const type = { names: 25, marks: 20, line: 1.8 };
    const upright = { ...data, area: uprightArea(data, 1000, type) };
    for (const turn of [-22, 0, 22]) {
      const { point } = seenFrom(upright, turn);
      axisNumbers(upright, point, type).forEach((number, i) => {
        if (!number) return;
        const [x] = point(0, photograph.height, upright.marks[i].at);
        expect(number.last || number.right < x).toBe(true);
        expect(number.left).toBeGreaterThanOrEqual(0);
      });
    }
  });
});

describe("an upright drawing's numbers", () => {
  it("need less room when they're short, since the unit isn't beside the axis", () => {
    const type = { names: 25, marks: 20, line: 1.8 };
    const roomFor = (name: string) =>
      uprightArea({ marks: [{ at: 1, name, named: true }] }, 1000, type).padding
        .left;
    expect(roomFor("12,000")).toBeLessThan(roomFor("light-years"));
  });

  it("leave one out rather than let it touch the one above or below it", () => {
    const type = { names: 25, marks: 20, line: 1.8 };
    const area = uprightArea(data, 1000, type);
    const { point } = seenFrom({ ...data, area }, 0);
    const [, bottom] = point(0, photograph.height, 0);
    const [, top] = point(0, photograph.height, 1);
    const apart = (units: number) => units / (bottom - top);
    const shown = (gap: number) => {
      const marks = [0.3, 0.3 + apart(gap), 0.9].map((at) => ({
        at,
        name: "100",
        named: true,
      }));
      return axisNumbers({ ...data, area, marks }, point, type)[1];
    };
    expect(shown(21)).toBeUndefined();
    expect(shown(30)).toBeDefined();
  });
});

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
      axis(far, 35, marks).match(/<text [^>]*>(?!light-years)/g)!.length;
    expect(far.marks.some(({ named }) => !named)).toBe(true);
    expect(numbers(6)).toBe(far.marks.length);
    expect(numbers(14)).toBe(far.marks.filter(({ named }) => named).length);
  });

  it("keeps the last mark and its unit inside the drawing, even in large type", () => {
    const marks = 18;
    const left = Number(
      axis(data, 0, marks).match(/<text x="([\d.-]+)"[^>]*>light-years/)![1],
    );
    const unitWidth = "light-years".length * 0.6 * marks;
    expect(left + unitWidth).toBeLessThanOrEqual(AREA.width);
  });
});
