import { describe, expect, it } from "vitest";
import {
  constellationAt,
  constellationNames,
} from "@/utils/sky/constellations";

describe("constellationAt", () => {
  it.each([
    ["the Rosette Nebula", 97.98, 4.95, "Mon"],
    ["Betelgeuse", 88.793, 7.407, "Ori"],
    ["Sirius", 101.287, -16.716, "CMa"],
    ["the Andromeda Galaxy", 10.685, 41.269, "And"],
    ["Omega Centauri", 201.697, -47.48, "Cen"],
    ["Polaris", 37.955, 89.264, "UMi"],
    ["Alpheratz", 2.097, 29.091, "And"],
    ["the south celestial pole", 0, -90, "Oct"],
  ])("puts %s in its constellation", (_, ra, dec, name) => {
    expect(constellationAt(ra, dec)).toBe(name);
  });

  // These stars sit so close to a border that they land in the wrong
  // constellation unless their positions are first moved to 1875.
  it.each([
    ["Elnath", 81.573, 28.608, "Tau"],
    ["Algenib", 3.309, 15.184, "Peg"],
  ])("puts %s, near a border, on the right side of it", (_, ra, dec, name) => {
    expect(constellationAt(ra, dec)).toBe(name);
  });

  it("names all 88 constellations somewhere on the sky", () => {
    const found = new Set<string>();
    for (let ra = 0; ra < 360; ra += 1)
      for (let dec = -89.5; dec < 90; dec += 1)
        found.add(constellationAt(ra, dec));
    expect([...found].toSorted()).toEqual(
      Object.keys(constellationNames).toSorted(),
    );
  });
});
