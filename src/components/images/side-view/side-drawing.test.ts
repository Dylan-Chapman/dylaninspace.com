import { describe, expect, it } from "vitest";
import type { DepthLayers } from "@/utils/depth-layers";
import {
  AREA,
  ellipseOnLayer,
  sideDrawing,
  sideDrawingData,
  starsOnAxis,
  steadyPlaces,
  USUAL_TYPE,
} from "./side-drawing";

const outline = { x: 500, y: 400, rx: 120, ry: 80, rotation: 20 };
const photograph = { width: 1000, height: 800, angle: 0.02 };
const star = (distance: number) => ({
  x: 300,
  y: 200,
  distance,
  magnitude: 9,
  color: 800,
});
const layers: DepthLayers = {
  objects: [
    { name: "Flaming Star Nebula", distance: 1500, outline },
    { name: "IC 417", distance: 6500, outline: { ...outline, x: 200 } },
  ],
  behind: [
    {
      x: 700,
      y: 600,
      distance: 3000,
      outline: { x: 700, y: 600, rx: 6, ry: 3, rotation: 30 },
    },
  ],
  stars: [star(400), star(9000)],
};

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

describe("sideDrawing", () => {
  const data = sideDrawingData(layers, photograph);
  const lastMarkLeft = (front: string) =>
    Number(front.match(/<text x="([\d.-]+)"[^>]*>[^<]*<tspan/)![1]);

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

  it("draws a galaxy behind as its outline seen on its layer, narrower as the drawing turns", () => {
    const outline = { x: 700, y: 600, rx: 60, ry: 60, rotation: 0 };
    const seen = (turn: number) =>
      ellipseOnLayer(outline, 0.5, sideDrawing(data, turn).point);
    const straightOn = seen(0);
    const turned = seen(60);
    expect(straightOn.ry / straightOn.rx).toBeGreaterThan(0.9);
    expect(turned.ry / turned.rx).toBeLessThan(0.7);
    expect(turned.rx).toBeCloseTo(straightOn.rx, 0);
  });

  it("keeps a galaxy behind's long side where it points on the photograph, seen straight on", () => {
    const { point } = sideDrawing(data, 0);
    const outline = { x: 700, y: 600, rx: 60, ry: 20, rotation: 30 };
    const { rotation } = ellipseOnLayer(outline, 0.5, point);
    expect(Math.abs(rotation)).toBeCloseTo(30, -1);
  });

  it("marks each object's distance with a dot on the axis", () => {
    const { point, behind } = sideDrawing(data, 35);
    for (const { at } of data.objects) {
      const [x, y] = point(photograph.width, photograph.height, at).map(
        (value) => Math.round(value * 100) / 100,
      );
      expect(behind).toContain(`<circle cx="${x}" cy="${y}" r="2"`);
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

  it("gives each name one place that has room as the drawing turns, so it can stay there", () => {
    const steady = steadyPlaces(data);
    expect(steady).toHaveLength(2);
    for (const turn of [0, 20, 40, 60, 80]) {
      expect(sideDrawing(data, turn, USUAL_TYPE, { steady }).names).toEqual(
        steady,
      );
    }
  });

  it("leaves out a name with room at too few turns, rather than flash it on for a moment", () => {
    const steady = steadyPlaces(data, { names: 200, marks: 9 });
    expect(steady[1]).toBeUndefined();
    expect(
      sideDrawing(data, 35, { names: 200, marks: 9 }, { steady }).names[1],
    ).toBeUndefined();
  });

  it("numbers every mark on the axis when all the numbers fit, and only the named ones when they don't", () => {
    const far = sideDrawingData(
      {
        objects: [
          { name: "Pinwheel Galaxy", distance: 2.1e7, outline },
          { name: "NGC 5422", distance: 1e8, outline },
          { name: "M1", distance: 6500, outline },
        ],
        behind: [],
        stars: [star(60)],
      },
      photograph,
    );
    const numbers = (marks: number) =>
      sideDrawing(far, 35, { names: 12.5, marks }).front.match(
        /<text x="[\d.]+" y="[\d.]+">[^<]+/g,
      )!.length;
    expect(far.marks.some(({ named }) => !named)).toBe(true);
    expect(numbers(6)).toBe(far.marks.length);
    expect(numbers(14)).toBe(far.marks.filter(({ named }) => named).length);
  });

  it("draws names and the axis's numbers at the type size it's given", () => {
    const larger = { names: 24, marks: 18 };
    const { front } = sideDrawing(data, 35, larger);
    expect(front).toContain(`font-size="24"`);
    expect(front).toContain(`font-size="18"`);
    expect(sideDrawing(data, 35).front).toContain(
      `font-size="${USUAL_TYPE.names}"`,
    );
  });

  it("keeps the last mark and its unit inside the drawing, even in large type", () => {
    const marks = 18;
    const left = lastMarkLeft(sideDrawing(data, 0, { names: 15, marks }).front);
    const unitWidth = "light-years".length * 0.6 * marks;
    expect(left + unitWidth).toBeLessThanOrEqual(AREA.width);
  });
});
