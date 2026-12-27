import { describe, expect, it } from "vitest";
import { objectsIn, stepThrough } from "./group";

const companion = { simbad: "NGC 5474" };
const galaxyBehind = { simbad: "LEDA 2480744", behind: true };

describe("what a group takes in", () => {
  const objects = [companion, { simbad: "NGC 5477" }, galaxyBehind];

  it("takes in the objects it names", () => {
    expect(objectsIn({ objects: ["NGC 5477"] }, objects)).toEqual([1]);
  });

  it("takes in every galaxy behind, and nothing the entry lists, when it's the galaxies behind", () => {
    expect(objectsIn({ behind: true }, objects)).toEqual([2]);
  });

  it("leaves the quasars out of the galaxies behind, since they look like stars", () => {
    const quasar = {
      simbad: "QSO B1400+5409",
      behind: true,
      quasar: { magnitude: 17.5 },
    };
    expect(objectsIn({ behind: true }, [quasar, galaxyBehind])).toEqual([1]);
    expect(objectsIn({ objects: [quasar.simbad] }, [quasar])).toEqual([0]);
  });

  it("lists what it takes in by the photograph's order, not the link's", () => {
    const group = { behind: true, objects: ["NGC 5477", "NGC 5474"] };
    expect(objectsIn(group, objects)).toEqual([0, 1, 2]);
  });

  it("takes in nothing when there's no group", () => {
    expect(objectsIn(undefined, objects)).toEqual([]);
    expect(objectsIn({}, objects)).toEqual([]);
  });
});

describe("stepping through with N", () => {
  const order = [4, 7, 2];

  it("goes to the next one, and from nothing chosen to the first", () => {
    expect(stepThrough(order, -1, 1)).toBe(4);
    expect(stepThrough(order, 4, 1)).toBe(7);
  });

  it("goes back from nothing chosen to the last", () => {
    expect(stepThrough(order, -1, -1)).toBe(2);
    expect(stepThrough(order, 7, -1)).toBe(4);
  });

  it("chooses nothing past either end, so the next step starts again", () => {
    expect(stepThrough(order, 2, 1)).toBe(-1);
    expect(stepThrough(order, 4, -1)).toBe(-1);
  });

  it("starts at an end from something chosen outside the order", () => {
    expect(stepThrough(order, 9, 1)).toBe(4);
    expect(stepThrough(order, 9, -1)).toBe(2);
  });

  it("chooses nothing when there's nothing to step through", () => {
    expect(stepThrough([], -1, 1)).toBe(-1);
  });
});
