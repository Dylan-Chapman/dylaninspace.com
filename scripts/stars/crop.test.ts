import { describe, expect, it } from "vitest";
import { cropAround } from "./crop.ts";

// As on the Flaming Star mosaic, 8,588 by 6,408 pixels.
const mosaic = { width: 8588, height: 6408 };
const tadpoles = { x: 4521, y: 1591, rx: 987, ry: 1002, rotation: 0 };

describe("the part of the photograph where fainter stars are saved", () => {
  it("frames the object with room around it, centered on it", () => {
    const crop = cropAround(tadpoles, mosaic);
    expect(crop.width).toBeGreaterThan(2 * 987);
    expect(crop.left + crop.width / 2).toBeCloseTo(4521, 0);
    expect(crop.top + crop.height / 2).toBeCloseTo(1591, 0);
  });

  it("frames a turned outline by how far it reaches across and down", () => {
    const long = { x: 4000, y: 3000, rx: 2000, ry: 200, rotation: 90 };
    const crop = cropAround(long, mosaic);
    expect(crop.height).toBeGreaterThan(crop.width);
  });

  it("shows at least a third of the photograph's shorter side around a small object", () => {
    const small = { x: 8161, y: 2529, rx: 234, ry: 184, rotation: 0 };
    expect(cropAround(small, mosaic).width).toBe(Math.round(6408 / 3));
  });

  it("stays inside the photograph for an object by its edge", () => {
    const small = { x: 8500, y: 100, rx: 234, ry: 184, rotation: 0 };
    const crop = cropAround(small, mosaic);
    expect(crop.left + crop.width).toBe(mosaic.width);
    expect(crop.top).toBe(0);
  });

  it("never reaches past the photograph for an object larger than it", () => {
    const huge = { x: 4294, y: 3204, rx: 9000, ry: 9000, rotation: 0 };
    expect(cropAround(huge, mosaic)).toMatchObject({
      left: 0,
      top: 0,
      ...mosaic,
    });
  });
});
