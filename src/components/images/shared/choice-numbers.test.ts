import { describe, expect, it } from "vitest";
import { choiceNumbers } from "./choice-numbers";

// A photograph with two objects.
const { ofStar, objectOf, starOf } = choiceNumbers(2);

describe("numbering what can be chosen", () => {
  it("numbers objects first, then stars", () => {
    expect(objectOf(1)).toBe(1);
    expect(ofStar(0)).toBe(2);
    expect(starOf(2)).toBe(0);
  });

  it("tells a star from an object", () => {
    expect(objectOf(2)).toBe(-1);
    expect(starOf(1)).toBe(-1);
  });

  it("keeps nothing as nothing", () => {
    expect([ofStar(-1), objectOf(-1), starOf(-1)]).toEqual([-1, -1, -1]);
  });

  it("numbers stars from the start when there are no objects", () => {
    const stars = choiceNumbers(0);
    expect(stars.ofStar(0)).toBe(0);
    expect(stars.starOf(0)).toBe(0);
    expect(stars.objectOf(0)).toBe(-1);
  });
});
