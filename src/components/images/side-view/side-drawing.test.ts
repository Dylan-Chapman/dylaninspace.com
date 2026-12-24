import { describe, expect, it } from "vitest";
import { data, photograph } from "./layers-for-tests";
import { USUAL_TYPE } from "./side-data";
import { sideDrawing } from "./side-drawing";

describe("sideDrawing", () => {
  it("draws each object's layer from the photograph's pixels", () => {
    const { layers: transforms } = sideDrawing(data, 35);
    expect(transforms).toHaveLength(2);
    expect(transforms[0]).toMatch(/^matrix\(/);
  });

  it("gives the same drawing for the same turn", () => {
    expect(sideDrawing(data, 50)).toEqual({
      ...sideDrawing(data, 50),
      point: expect.any(Function),
    });
  });

  it("moves its layers as it turns", () => {
    expect(sideDrawing(data, 10).layers).not.toEqual(
      sideDrawing(data, 60).layers,
    );
  });

  it("keeps the same dashes on the frame as it turns, so they don't slide along it", () => {
    const dashes = (turn: number) =>
      sideDrawing(data, turn)
        .behind.match(/<g class="stroke-accent"[^>]*>(.*?)<\/g>/)![1]
        .match(/pathLength="[\d.]+"/g);
    expect(dashes(10)).toHaveLength(4);
    expect(dashes(10)).toEqual(dashes(60));
  });

  it("marks each object's distance with a dot on the axis", () => {
    const { point, behind } = sideDrawing(data, 35);
    for (const { at } of data.objects) {
      const [x, y] = point(photograph.width, photograph.height, at).map(
        (value) => Math.round(value * 100) / 100,
      );
      expect(behind).toContain(`<circle cx="${x}" cy="${y}" r="`);
    }
  });

  it("gives back where each name went, for the next turn to start from", () => {
    const { names } = sideDrawing(data, 35);
    expect(names).toEqual([
      { side: "above", align: "middle" },
      { side: "above", align: "middle" },
    ]);
    expect(sideDrawing(data, 36, USUAL_TYPE, { was: names }).names).toEqual(
      names,
    );
  });

  it("draws names and the axis's numbers at the type size it's given", () => {
    const larger = { names: 24, marks: 18, line: 0.75 };
    const { front } = sideDrawing(data, 35, larger);
    expect(front).toContain(`font-size="24"`);
    expect(front).toContain(`font-size="18"`);
    expect(sideDrawing(data, 35).front).toContain(
      `font-size="${USUAL_TYPE.names}"`,
    );
  });
});
