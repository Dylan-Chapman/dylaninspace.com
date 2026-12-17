import { describe, expect, it } from "vitest";
import { halfHeightOf, placeNames, ringRadius } from "./object-labels";

const area = { width: 1000, height: 800 };
const named = (x: number, y: number, more = {}) => ({
  x,
  y,
  halfHeight: 20,
  width: 100,
  height: 30,
  ...more,
});

describe("a ring around an outline", () => {
  it("is drawn a few pixels outside it, so its line doesn't cover a small galaxy", () => {
    expect(ringRadius(10)).toBe(14);
    expect(ringRadius(300)).toBe(304);
  });

  it("is never smaller than a small ring, however small the outline", () => {
    expect(ringRadius(0.5)).toBe(8);
  });
});

describe("an outline's reach above and below its middle", () => {
  it("is the half-extent across a level outline, and along an upright one", () => {
    expect(halfHeightOf(50, 20, 0)).toBeCloseTo(20);
    expect(halfHeightOf(50, 20, Math.PI / 2)).toBeCloseTo(50);
  });
});

describe("where objects' names go", () => {
  it("goes above the outline, centered on its line", () => {
    expect(placeNames([named(500, 400)], area)).toEqual([
      { x: 500, y: 380, below: false, align: "middle" },
    ]);
  });

  it("goes below an outline too near the top for it to fit above", () => {
    expect(placeNames([named(500, 40)], area)).toEqual([
      { x: 500, y: 60, below: true, align: "middle" },
    ]);
  });

  it("starts or ends at the line near a side, so it stays inside", () => {
    const near = (x: number) => placeNames([named(x, 400)], area)[0]?.align;
    expect(near(30)).toBe("start");
    expect(near(970)).toBe("end");
  });

  it("moves aside, then below, rather than cover a name placed before it", () => {
    expect(
      placeNames([named(500, 400), named(560, 400), named(520, 400)], area),
    ).toEqual([
      { x: 500, y: 380, below: false, align: "middle" },
      { x: 560, y: 380, below: false, align: "start" },
      { x: 520, y: 420, below: true, align: "middle" },
    ]);
  });

  it("leaves out a name with no room anywhere", () => {
    const crowd = [named(500, 400), named(500, 400), named(500, 400)];
    crowd.push(named(500, 400));
    expect(placeNames(crowd, area).at(-1)).toBeUndefined();
  });

  it("tries below first when asked", () => {
    expect(
      placeNames([named(500, 400, { belowFirst: true })], area)[0]?.below,
    ).toBe(true);
  });

  it("keeps clear of a mark it mustn't cover, moving aside first", () => {
    const line = { left: 440, right: 470, top: 340, bottom: 380 };
    expect(placeNames([named(500, 400)], area, [line])).toEqual([
      { x: 500, y: 380, below: false, align: "start" },
    ]);
  });

  it("goes to the other side when a mark it mustn't cover fills its first one", () => {
    const line = { left: 380, right: 620, top: 340, bottom: 380 };
    expect(placeNames([named(500, 400)], area, [line])[0]?.below).toBe(true);
  });

  it("keeps the place it had last time while that's still clear, even when a better one is", () => {
    const was = { below: false, align: "end" } as const;
    expect(placeNames([named(500, 400, { was })], area)).toEqual([
      { x: 500, y: 380, below: false, align: "end" },
    ]);
  });

  it("leaves the place it had last time once something is in the way", () => {
    const was = { below: false, align: "end" } as const;
    const line = { left: 410, right: 440, top: 340, bottom: 380 };
    expect(placeNames([named(500, 400, { was })], area, [line])).toEqual([
      { x: 500, y: 380, below: false, align: "middle" },
    ]);
  });
});
