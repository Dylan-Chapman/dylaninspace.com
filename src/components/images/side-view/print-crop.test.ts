import { describe, expect, it } from "vitest";
import { printCrop } from "./print-crop";

const round = (crop: Record<string, number>) =>
  Object.fromEntries(Object.entries(crop).map(([k, v]) => [k, Math.round(v)]));

describe("printCrop", () => {
  it("frames the outline with a little sky around it", () => {
    const crop = printCrop(
      { x: 1000, y: 800, rx: 100, ry: 80, rotation: 0 },
      4000,
      3000,
    );
    expect(round(crop)).toEqual({ x: 885, y: 708, width: 230, height: 184 });
  });

  it("measures a turned outline by how far it reaches", () => {
    const crop = printCrop(
      { x: 1000, y: 800, rx: 100, ry: 80, rotation: 90 },
      4000,
      3000,
    );
    expect(round(crop)).toEqual({ x: 908, y: 685, width: 184, height: 230 });
  });

  it("widens the print of a long, thin object", () => {
    const crop = printCrop(
      { x: 1000, y: 800, rx: 300, ry: 30, rotation: 0 },
      4000,
      3000,
    );
    expect(round(crop)).toEqual({ x: 655, y: 570, width: 690, height: 460 });
  });

  it("shows a tiny object small, with more of the sky around it", () => {
    const crop = printCrop(
      { x: 1178, y: 334, rx: 13, ry: 9, rotation: 0 },
      2000,
      1508,
    );
    expect(crop.width).toBeGreaterThan(4 * 13);
    expect(crop.height).toBe(crop.width);
  });

  it("trims the print where the outline reaches an edge", () => {
    const crop = printCrop(
      { x: 50, y: 2980, rx: 100, ry: 100, rotation: 0 },
      4000,
      3000,
    );
    expect(round(crop)).toEqual({ x: 0, y: 2865, width: 165, height: 135 });
  });

  it("trims a print that's larger than the photograph to its edges", () => {
    const crop = printCrop(
      { x: 1890, y: 3400, rx: 2060, ry: 2950, rotation: 0 },
      8588,
      6408,
    );
    expect(round(crop)).toEqual({ x: 0, y: 8, width: 4259, height: 6401 });
  });
});
