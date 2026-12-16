import { describe, expect, it } from "vitest";
import { groupHas } from "./group";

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
