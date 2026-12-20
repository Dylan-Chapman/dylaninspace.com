import { describe, expect, it } from "vitest";
import { data } from "./layers-for-tests";
import { seenFrom, USUAL_TYPE, type TypeSizes } from "./side-data";
import { placeSideNames, steadyPlaces, type NameMemory } from "./side-names";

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
    const huge = { names: 200, marks: 9 };
    const steady = steadyPlaces(data, huge);
    expect(steady[1]).toBeUndefined();
    expect(placedAt(35, { steady }, huge)[1]).toBeUndefined();
  });
});
