import { describe, expect, it } from "vitest";
import {
  frontMatterOf,
  handlesOf,
  isInside,
  movedBy,
  resizedTo,
  turnedTo,
} from "./outline-edit";

// IC 410 on the Flaming Star's photograph, twice the size it was measured at.
const ic410 = { x: 9440, y: 3080, rx: 3090, ry: 3460, rotation: 0 };

describe("an outline in the editor", () => {
  it("puts its handles at the ends of its width and height, and past its top", () => {
    const handles = handlesOf(ic410, 50);
    expect(handles.width).toEqual({ x: 12_530, y: 3080 });
    expect(handles.height).toEqual({ x: 9440, y: 6540 });
    expect(handles.turn).toEqual({ x: 9440, y: 3080 - 3460 - 50 });
  });

  it("turns its handles with it", () => {
    const turned = { ...ic410, rotation: 90 };
    const { width, height } = handlesOf(turned, 50);
    expect(width.x).toBeCloseTo(9440);
    expect(width.y).toBeCloseTo(3080 + 3090);
    expect(height.x).toBeCloseTo(9440 - 3460);
    expect(height.y).toBeCloseTo(3080);
  });

  it("knows what's inside it, along its own turned sides", () => {
    expect(isInside(ic410, { x: 9440, y: 3080 })).toBe(true);
    expect(isInside(ic410, { x: 9440 + 3000, y: 3080 })).toBe(true);
    expect(isInside(ic410, { x: 9440 + 3200, y: 3080 })).toBe(false);
    const turned = { ...ic410, rotation: 90 };
    expect(isInside(turned, { x: 9440 + 3200, y: 3080 })).toBe(true);
    expect(isInside(turned, { x: 9440, y: 3080 + 3200 })).toBe(false);
  });

  it("moves by as far as the pointer does", () => {
    expect(movedBy(ic410, -40, 25)).toMatchObject({ x: 9400, y: 3105 });
  });

  it("resizes only along the side whose handle is pulled", () => {
    const pulled = resizedTo(ic410, "width", { x: 12_000, y: 9000 });
    expect(pulled).toMatchObject({ rx: 2825, ry: 3460, y: 3080 });
  });

  it("keeps the opposite side where it is, so only the pulled side moves", () => {
    const pulled = resizedTo(ic410, "width", { x: 12_000, y: 3080 });
    expect(pulled.x - pulled.rx).toBe(ic410.x - ic410.rx);
    expect(pulled.x + pulled.rx).toBe(12_000);
  });

  it("resizes along its own turned sides", () => {
    const turned = { ...ic410, rotation: 90 };
    // Turned a quarter turn clockwise, its height runs from right to left.
    const top = 9440 + 3460;
    const pulled = resizedTo(turned, "height", { x: top - 2000, y: 3080 });
    expect(pulled.ry).toBeCloseTo(1000);
    expect(pulled.x).toBeCloseTo(top - 1000);
    expect(pulled.rx).toBe(3090);
  });

  it("stops at its smallest when pulled past the opposite side", () => {
    const pulled = resizedTo(ic410, "width", { x: 0, y: 3080 });
    expect(pulled.rx).toBe(2);
    expect(pulled.x - pulled.rx).toBe(ic410.x - ic410.rx);
  });

  it("turns so its top points at the pointer", () => {
    expect(turnedTo(ic410, { x: 9540, y: 3080 }).rotation).toBeCloseTo(90);
    expect(turnedTo(ic410, { x: 9340, y: 2980 }).rotation).toBeCloseTo(-45);
  });
});

describe("the front matter an outline is copied as", () => {
  it("is in the pixels the plate solve was measured in", () => {
    expect(frontMatterOf(ic410, 2)).toBe(
      "outline: { x: 4720, y: 1540, width: 3090, height: 3460 }",
    );
  });

  it("gives whole pixels and degrees", () => {
    const traced = { x: 100.4, y: 99.6, rx: 10.26, ry: 5.2, rotation: 29.6 };
    expect(frontMatterOf(traced, 1)).toBe(
      "outline: { x: 100, y: 100, width: 21, height: 10, angle: 30 }",
    );
  });

  it("keeps its angle within a quarter turn either way, since half a turn looks the same", () => {
    const angleOf = (rotation: number) =>
      frontMatterOf({ ...ic410, rotation }, 1).match(/angle: (-?\d+)/)?.[1];
    expect(angleOf(170)).toBe("-10");
    expect(angleOf(-100)).toBe("80");
    expect(angleOf(-90)).toBe("90");
    expect(angleOf(180)).toBeUndefined();
  });
});
