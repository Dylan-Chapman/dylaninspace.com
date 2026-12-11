import { describe, expect, it } from "vitest";
import { choicesOf } from "./choices";
import type { ObjectFinder } from "./find-object";
import type { StarFinder } from "./find-star";

// Three stars, all on the stage, found from the brightest as find-star does,
// and two objects, of which only the second is on the stage.
const stars = {
  at: (point: number[]) => (point[0] === 1 ? 2 : -1),
  next: (from: number, step: 1 | -1) => {
    const next = from >= 0 ? from + step : step > 0 ? 0 : 2;
    return next >= 0 && next < 3 ? next : -1;
  },
} as unknown as StarFinder;
const objects = {
  count: 2,
  at: (point: number[]) => (point[1] === 1 ? 0 : -1),
  onStage: (object: number) => object === 1,
} as unknown as ObjectFinder;
const choices = choicesOf(stars, 3, objects);

describe("choices", () => {
  it("number objects on from the stars", () => {
    expect(choices.ofObject(1)).toBe(4);
    expect(choices.objectOf(4)).toBe(1);
    expect(choices.objectOf(2)).toBe(-1);
    expect(choices.isStar(2)).toBe(true);
    expect(choices.isStar(3)).toBe(false);
  });

  it("find a star's light before the object around it", () => {
    expect(choices.at([1, 1], 0)).toBe(2);
    expect(choices.at([0, 1], 0)).toBe(3);
    expect(choices.at([0, 0], 0)).toBe(-1);
  });

  it("step through the objects on the stage, then the stars, then nothing", () => {
    const steps = [choices.next(-1, 1)];
    while (steps.at(-1)! >= 0) steps.push(choices.next(steps.at(-1)!, 1));
    expect(steps).toEqual([4, 0, 1, 2, -1]);
  });

  it("step back the other way", () => {
    const steps = [choices.next(-1, -1)];
    while (steps.at(-1)! >= 0) steps.push(choices.next(steps.at(-1)!, -1));
    expect(steps).toEqual([2, 1, 0, 4, -1]);
  });
});
