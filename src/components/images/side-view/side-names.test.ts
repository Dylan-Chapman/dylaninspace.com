import { describe, expect, it } from "vitest";
import { data, flamingStar } from "./layers-for-tests";
import { seenFrom, USUAL_TYPE, type TypeSizes } from "./side-data";
import { overlaps } from "@/utils/boxes";
import { nameBoxAt } from "@/utils/object-labels";
import { axisNumbers } from "./side-axis";
import {
  namesToPlace,
  nameWidth,
  placeSideNames,
  steadyPlaces,
  type NameMemory,
} from "./side-names";

const placedAt = (
  turn: number,
  memory: NameMemory,
  type: TypeSizes = USUAL_TYPE,
) =>
  placeSideNames(data, seenFrom(data, turn), type, memory).map(
    (place) => place && { side: place.side, align: place.align },
  );

describe("steadyPlaces", () => {
  it("gives each name one place that has room as the drawing turns, so it can stay there", () => {
    const steady = steadyPlaces(data, USUAL_TYPE);
    expect(steady).toHaveLength(2);
    for (const turn of [0, 20, 40, 60, 80]) {
      expect(placedAt(turn, { steady })).toEqual(steady);
    }
  });

  it("leaves out a name with room at too few turns, rather than flash it on for a moment", () => {
    const huge = { names: 200, marks: 9, line: 0.75 };
    const steady = steadyPlaces(data, huge);
    expect(steady[1]).toBeUndefined();
    expect(placedAt(35, { steady }, huge)[1]).toBeUndefined();
  });

  it("still draws a name with room at most turns, though in no one place", () => {
    // NGC 1931's name, on a phone, beside IC 417's.
    const phone = { names: 22.4, marks: 18.7, line: 0.75 };
    expect(steadyPlaces(flamingStar, phone)[4]).toBeDefined();
  });
});

describe("placeSideNames", () => {
  it("keeps every name off the axis's numbers", () => {
    const type = { names: 40, marks: 30, line: 0.75 };
    for (let turn = 0; turn <= 80; turn += 5) {
      const view = seenFrom(data, turn);
      const names = namesToPlace(data, view, type);
      const numbers = axisNumbers(data, view.point, type).filter(
        (number) => number !== undefined,
      );
      placeSideNames(data, view, type, {}).forEach((place, i) => {
        if (!place) return;
        const box = nameBoxAt(names[i], place);
        expect(numbers.some((number) => overlaps(box, number))).toBe(false);
      });
    }
  });
});

describe("nameWidth", () => {
  it.each([
    // Measured in the browser at a type size of 100.
    ["NGC 1893", 429],
    ["Flaming Star Nebula", 876],
    ["M101", 253],
    ["IC 410", 278],
  ])("estimates %s within a tenth of its width", (name, measured) => {
    expect(nameWidth(name, 100)).toBeGreaterThan(measured * 0.95);
    expect(nameWidth(name, 100)).toBeLessThan(measured * 1.1);
  });
});
