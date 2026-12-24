import { describe, expect, it } from "vitest";
import { flamingStar, layers, photograph } from "./layers-for-tests";
import {
  AREA,
  areaWithin,
  sideDrawingData,
  starsOnAxis,
  USUAL_TYPE,
} from "./side-data";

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

describe("areaWithin", () => {
  it("keeps the usual area when there's no more room", () => {
    expect(areaWithin(flamingStar, 300, USUAL_TYPE).height).toBe(AREA.height);
  });

  it("grows into a taller room, but only as far as the drawing needs", () => {
    expect(areaWithin(flamingStar, 450, USUAL_TYPE).height).toBe(450);
    expect(areaWithin(flamingStar, 5000, USUAL_TYPE).height).toBeLessThan(5000);
  });

  it("keeps less room around the drawing when the names are drawn smaller", () => {
    const usual = areaWithin(flamingStar, 380, USUAL_TYPE).padding;
    const small = areaWithin(flamingStar, 380, {
      names: 6,
      marks: 5,
      line: 0.75,
    }).padding;
    expect(small.top).toBeLessThan(usual.top);
    expect(small.right).toBeLessThan(usual.right);
    expect(small.bottom).toBeLessThan(usual.bottom);
  });

  it("never keeps more room for large names than the usual area does", () => {
    const { top, right, left } = areaWithin(flamingStar, 380, {
      names: 22,
      marks: 18,
      line: 0.75,
    }).padding;
    expect({ top, right, left }).toEqual({
      top: AREA.padding.top,
      right: AREA.padding.right,
      left: AREA.padding.left,
    });
  });

  it("keeps room under the axis for two lines of large numbers", () => {
    const { bottom } = areaWithin(flamingStar, 380, {
      names: 22,
      marks: 18,
      line: 0.75,
    }).padding;
    expect(bottom).toBeGreaterThanOrEqual(2.5 * 18);
  });
});
