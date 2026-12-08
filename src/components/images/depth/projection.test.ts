import { describe, expect, it } from "vitest";
import type { PlateSolve } from "@/utils/stars";
import { projectionFor, type StageSize } from "./projection";
import { travelFor } from "./travel";

// A photograph of the Rosette Nebula, 3,000 by 2,000 pixels, at about 2
// arcseconds a pixel, turned 12° from north, with y increasing down the
// photograph.
const width = 3000;
const height = 2000;
const scale = 2 / 3600;
const turn = (12 * Math.PI) / 180;
const plateSolve: PlateSolve = {
  CRPIX1: 1480.5,
  CRPIX2: 1020.5,
  CRVAL1: 98.0,
  CRVAL2: 4.9,
  CD1_1: -scale * Math.cos(turn),
  CD1_2: scale * Math.sin(turn),
  CD2_1: scale * Math.sin(turn),
  CD2_2: -scale * Math.cos(turn),
};
const nebula = 5200;
const photographed = { plateSolve, width, height, distance: nebula };

// A stage 800 by 600 pixels on the page, on a screen with two pixels of the
// canvas to each pixel of the page. It's wider than the photograph for its
// height, so from Earth the photograph fills its width and leaves room above
// and below.
const canvas: StageSize = {
  clientWidth: 800,
  clientHeight: 600,
  width: 1600,
  height: 1200,
};

const travel = travelFor(nebula);
const projection = projectionFor(photographed, canvas, travel);

// Where a point appears on the photograph, as seen from a spot: where it
// appears on the stage, turned back into the photograph's pixels.
function seenOnPhotograph(
  point: number[],
  spot: { along: number; x: number; y: number },
) {
  const { eye, aim } = projection.camera(spot);
  const [x, y] = projection.within(spot.along, spot.x, spot.y);
  const [right, down] = projection.onStage(point, eye, aim, spot.along);
  const scale = projection.photoPixelsPerPixel(spot.along);
  return [x + right * scale, y + down * scale];
}

const fromEarth = { along: 0, x: width / 2, y: height / 2 };

describe("from Earth", () => {
  const pixels = [
    [width / 2, height / 2],
    [plateSolve.CRPIX1, plateSolve.CRPIX2],
    [0, 0],
    [width, 0],
    [212.4, 1873.9],
    [2999.5, 1500.25],
  ];

  it("shows every star where the photograph has it, whatever its distance", () => {
    for (const [x, y] of pixels) {
      for (const distance of [8, 140, 1800, nebula, 9300, 60_000]) {
        const point = projection.place(x, y, distance);
        const [seenX, seenY] = seenOnPhotograph(point, fromEarth);
        expect(seenX).toBeCloseTo(x, 6);
        expect(seenY).toBeCloseTo(y, 6);
      }
    }
  });

  it("shows the photograph's plane where the photograph has it", () => {
    for (const [x, y] of pixels) {
      const [seenX, seenY] = seenOnPhotograph(
        projection.onPlane(x, y),
        fromEarth,
      );
      expect(seenX).toBeCloseTo(x, 6);
      expect(seenY).toBeCloseTo(y, 6);
    }
  });

  it("can't move sideways, so the photograph always looks as it was taken", () => {
    const asked = { along: 0, x: 100, y: 1900 };
    expect(projection.within(asked.along, asked.x, asked.y)).toEqual([
      width / 2,
      height / 2,
    ]);
    expect(projection.camera(asked)).toEqual(projection.camera(fromEarth));
  });

  it("fits the whole photograph on the stage", () => {
    const shown = projection.photoPixelsPerPixel(0);
    expect(canvas.clientWidth * shown).toBeCloseTo(width, 6);
    expect(canvas.clientHeight * shown).toBeGreaterThanOrEqual(height);
  });
});

describe("placing stars", () => {
  it("puts a star at its own distance from Earth", () => {
    const point = projection.place(410, 1733, 2870);
    expect(Math.hypot(...point)).toBeCloseTo(2870, 6);
  });

  it("puts a star at the object's distance on the photograph's plane at the middle of the photograph", () => {
    const [x, y, z] = projection.place(
      plateSolve.CRPIX1,
      plateSolve.CRPIX2,
      nebula,
    );
    expect([x, y, z]).toEqual(
      projection.onPlane(plateSolve.CRPIX1, plateSolve.CRPIX2),
    );
  });
});

describe("moving sideways", () => {
  // The stage's corners, in the photograph's pixels, as seen from a spot.
  function stageCorners(along: number, x: number, y: number) {
    const [middleX, middleY] = projection.within(along, x, y);
    const scale = projection.photoPixelsPerPixel(along);
    const halfWidth = (canvas.clientWidth / 2) * scale;
    const halfHeight = (canvas.clientHeight / 2) * scale;
    return {
      left: middleX - halfWidth,
      right: middleX + halfWidth,
      top: middleY - halfHeight,
      bottom: middleY + halfHeight,
      middleY,
      halfHeight,
    };
  }

  it("keeps the photograph covering the stage wherever the reader asks to go", () => {
    for (const along of [0.2, 0.5, 0.8, 1]) {
      for (const [x, y] of [
        [-4000, -4000],
        [0, 0],
        [width, height],
        [width / 2, 0],
        [9000, height / 2],
        [700, 1300],
      ]) {
        const { left, right, top, bottom, halfHeight } = stageCorners(
          along,
          x,
          y,
        );
        expect(left).toBeGreaterThanOrEqual(-1e-9);
        expect(right).toBeLessThanOrEqual(width + 1e-9);
        if (halfHeight * 2 <= height) {
          expect(top).toBeGreaterThanOrEqual(-1e-9);
          expect(bottom).toBeLessThanOrEqual(height + 1e-9);
        }
      }
    }
  });

  it("keeps the photograph centered in a direction where it's smaller than the stage", () => {
    const along = 0.1;
    const { halfHeight, middleY } = stageCorners(along, width / 2, 0);
    expect(halfHeight * 2).toBeGreaterThan(height);
    expect(middleY).toBe(height / 2);
  });

  it("goes where the reader asks when that keeps the photograph covering the stage", () => {
    expect(projection.within(0.9, 1300, 900)).toEqual([1300, 900]);
  });
});
