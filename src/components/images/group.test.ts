import { describe, expect, it } from "vitest";
import { groupHas, stepThrough } from "./group";

const companion = { simbad: "NGC 5474" };
const galaxyBehind = { simbad: "LEDA 2480744", behind: true };

describe("what a group takes in", () => {
  it("takes in the objects it names", () => {
    const group = { objects: ["NGC 5474"] };
    expect(groupHas(group, companion)).toBe(true);
    expect(groupHas(group, { simbad: "NGC 5477" })).toBe(false);
  });

  it("takes in every galaxy behind, and nothing the entry lists, when it's the galaxies behind", () => {
    const group = { behind: true };
    expect(groupHas(group, galaxyBehind)).toBe(true);
    expect(groupHas(group, companion)).toBe(false);
  });

  it("takes in nothing when there's no group", () => {
    expect(groupHas(undefined, companion)).toBe(false);
    expect(groupHas({}, galaxyBehind)).toBe(false);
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
