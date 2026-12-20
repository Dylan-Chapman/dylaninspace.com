import { describe, expect, it } from "vitest";
import { layers, photograph } from "./layers-for-tests";
import { sideDrawingData, starsOnAxis } from "./side-data";

describe("sideDrawingData", () => {
  it("places each object along the axis by its distance, the photographed one first", () => {
    const { objects } = sideDrawingData(layers, photograph);
    expect(objects.map(({ name }) => name)).toEqual([
      "Flaming Star Nebula",
      "IC 417",
    ]);
    expect(objects[0].at).toBeLessThan(objects[1].at);
  });
});

describe("starsOnAxis", () => {
  it("keeps only the stars inside the axis, each at its share of the way along it", () => {
    const stars = starsOnAxis(layers);
    expect(stars).toHaveLength(1);
    expect(stars[0].at).toBeGreaterThan(0);
    expect(stars[0].at).toBeLessThan(1);
    expect(stars[0]).not.toHaveProperty("distance");
  });
});
