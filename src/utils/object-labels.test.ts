import { describe, expect, it } from "vitest";
import { halfHeightOf, namePlacement } from "./object-labels";

const photo = { width: 2000 };
const room = { across: 200, up: 100 };

describe("an outline's reach above and below its middle", () => {
  it("is the half-extent across a level outline, and along an upright one", () => {
    expect(halfHeightOf(50, 20, 0)).toBeCloseTo(20);
    expect(halfHeightOf(50, 20, Math.PI / 2)).toBeCloseTo(50);
  });
});

describe("where an object's name goes", () => {
  it("goes above the outline, lined up on its middle", () => {
    expect(
      namePlacement({ x: 1000, y: 750, halfHeight: 40 }, photo, room),
    ).toEqual({ x: 1000, y: 710, below: false, align: "middle" });
  });

  it("goes below an outline too near the top for it to fit above", () => {
    expect(
      namePlacement({ x: 1000, y: 120, halfHeight: 40 }, photo, room),
    ).toEqual({ x: 1000, y: 160, below: true, align: "middle" });
  });

  it("starts or ends at the line near a side, so it stays on the photograph", () => {
    const near = (x: number) =>
      namePlacement({ x, y: 750, halfHeight: 40 }, photo, room).align;
    expect(near(60)).toBe("start");
    expect(near(1950)).toBe("end");
  });
});
