import { describe, expect, it } from "vitest";
import { cutOutBox, shownAt } from "./cut-out";

const outline = { x: 500, y: 400, rx: 100, ry: 50, rotation: 0 };

describe("shownAt", () => {
  it("shows all of the photograph inside the outline", () => {
    expect(shownAt(outline, 500, 400)).toBe(1);
    expect(shownAt(outline, 570, 400)).toBe(1);
  });

  it("fades out a little past the outline", () => {
    expect(shownAt(outline, 600, 400)).toBeGreaterThan(0);
    expect(shownAt(outline, 600, 400)).toBeLessThan(1);
    expect(shownAt(outline, 630, 400)).toBe(0);
    expect(shownAt(outline, 500, 470)).toBe(0);
  });

  it("turns with the outline, clockwise", () => {
    const turned = { ...outline, rotation: 90 };
    expect(shownAt(turned, 500, 470)).toBe(1);
    expect(shownAt(turned, 580, 400)).toBe(0);
  });
});

describe("cutOutBox", () => {
  it("covers the outline and its soft edge in whole pixels", () => {
    expect(cutOutBox(outline, 2000, 1000)).toEqual({
      x: 370,
      y: 335,
      width: 260,
      height: 130,
    });
  });

  it("is trimmed at the photograph's edges", () => {
    const corner = { ...outline, x: 20, y: 10 };
    expect(cutOutBox(corner, 2000, 1000)).toEqual({
      x: 0,
      y: 0,
      width: 150,
      height: 75,
    });
  });
});
