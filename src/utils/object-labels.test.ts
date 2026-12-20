import { describe, expect, it } from "vitest";
import {
  halfHeightOf,
  halfWidthOf,
  nameAt,
  placeNames,
  ringRadius,
  samePlace,
} from "./object-labels";

const area = { width: 1000, height: 800 };
const named = (x: number, y: number, more = {}) => ({
  x,
  y,
  halfWidth: 20,
  halfHeight: 20,
  width: 100,
  height: 22,
  line: 8,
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

describe("an outline's reach left and right of its middle", () => {
  it("is the half-extent along a level outline, and across an upright one", () => {
    expect(halfWidthOf(50, 20, 0)).toBeCloseTo(50);
    expect(halfWidthOf(50, 20, Math.PI / 2)).toBeCloseTo(20);
  });
});

describe("where objects' names go", () => {
  it("goes above the outline, centered on its line", () => {
    expect(placeNames([named(500, 400)], area)).toEqual([
      { x: 500, y: 380, side: "above", align: "middle" },
    ]);
  });

  it("goes below an outline too near the top for it to fit above", () => {
    expect(placeNames([named(500, 40)], area)).toEqual([
      { x: 500, y: 60, side: "below", align: "middle" },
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
      { x: 500, y: 380, side: "above", align: "middle" },
      { x: 560, y: 380, side: "above", align: "start" },
      { x: 520, y: 420, side: "below", align: "middle" },
    ]);
  });

  it("leaves out a name with no room anywhere", () => {
    const crowd = [named(500, 400), named(500, 400), named(500, 400)];
    crowd.push(named(500, 400), named(500, 400));
    expect(placeNames(crowd, area).at(-1)).toBeUndefined();
  });

  it("tries the places it's given, in their order, and no others", () => {
    const left = { side: "left", align: "middle" } as const;
    const right = { side: "right", align: "middle" } as const;
    expect(
      placeNames([named(500, 400, { places: [left, right] })], area)[0]?.side,
    ).toBe("left");
    expect(
      placeNames([named(40, 400, { places: [left, right] })], area)[0]?.side,
    ).toBe("right");
    expect(
      placeNames([named(500, 400, { places: [] })], area)[0],
    ).toBeUndefined();
  });

  it("tries below first when asked", () => {
    expect(
      placeNames([named(500, 400, { belowFirst: true })], area)[0]?.side,
    ).toBe("below");
  });

  it("moves below or above as soon as asked, even with only two pixels to spare", () => {
    const above = { side: "above", align: "middle" } as const;
    const below = { side: "below", align: "middle", belowFirst: true } as const;
    expect(
      placeNames([named(500, 748, { was: above, belowFirst: true })], area)[0]
        ?.side,
    ).toBe("below");
    expect(placeNames([named(500, 52, { was: below })], area)[0]?.side).toBe(
      "above",
    );
  });

  it("keeps clear of a mark it mustn't cover, moving aside first", () => {
    const line = { left: 440, right: 470, top: 340, bottom: 380 };
    expect(placeNames([named(500, 400)], area, [line])).toEqual([
      { x: 500, y: 380, side: "above", align: "start" },
    ]);
  });

  it("avoids marks given for that name alone, and not for the others", () => {
    const line = { left: 380, right: 620, top: 340, bottom: 380 };
    const [kept, free] = placeNames(
      [named(500, 400, { avoid: [line] }), named(500, 100)],
      area,
    );
    expect(kept?.side).toBe("below");
    expect(free?.side).toBe("above");
    expect(placeNames([named(500, 400)], area)[0]?.side).toBe("above");
  });

  it("covers what it avoids rather than being left out", () => {
    const everywhere = { left: 0, right: 1000, top: 0, bottom: 800 };
    expect(
      placeNames([named(500, 400, { avoid: [everywhere] })], area)[0]?.side,
    ).toBe("above");
  });

  it("goes to the other side when a mark it mustn't cover fills its first one", () => {
    const line = { left: 380, right: 620, top: 340, bottom: 380 };
    expect(placeNames([named(500, 400)], area, [line])[0]?.side).toBe("below");
  });

  it("keeps where it is while that's clear and a better place has only just come clear", () => {
    // Centered above, the name would start 2 pixels inside the area.
    const was = { side: "above", align: "start" } as const;
    expect(placeNames([named(52, 400)], area)[0]?.align).toBe("middle");
    expect(placeNames([named(52, 400, { was })], area)[0]?.align).toBe("start");
  });

  it("moves to a better place once it has a few pixels to spare there", () => {
    const was = { side: "above", align: "start" } as const;
    expect(placeNames([named(60, 400, { was })], area)).toEqual([
      { x: 60, y: 380, side: "above", align: "middle" },
    ]);
  });

  it("goes back above an outline moving down from the top only once there's room to spare", () => {
    // Above, the name reaches 50 pixels up from the outline's middle.
    const was = { side: "below", align: "middle" } as const;
    const side = (y: number) =>
      placeNames([named(500, y, { was })], area)[0]?.side;
    expect(side(52)).toBe("below");
    expect(side(56)).toBe("above");
  });

  it("follows its outline to wherever it is now when it keeps the place it had", () => {
    // A name's last place also says where it was on the screen then.
    const was = { x: 300, y: 200, side: "below", align: "middle" } as const;
    expect(placeNames([named(500, 52, { was })], area)).toEqual([
      { x: 500, y: 72, side: "below", align: "middle" },
    ]);
  });

  it("doesn't move into a better place that would only just clear a mark it mustn't cover", () => {
    const was = { side: "above", align: "end" } as const;
    // Centered above, the name would end 2 pixels short of the mark.
    const mark = { left: 552, right: 600, top: 340, bottom: 380 };
    expect(placeNames([named(500, 400, { was })], area, [mark])[0]?.align).toBe(
      "end",
    );
  });

  it("leaves the place it had once something is in the way, for the best place that's clear", () => {
    const was = { side: "above", align: "end" } as const;
    const line = { left: 410, right: 440, top: 340, bottom: 380 };
    expect(placeNames([named(500, 400, { was })], area, [line])).toEqual([
      { x: 500, y: 380, side: "above", align: "middle" },
    ]);
  });

  it("goes to the right of the outline, centered on it, when a mark fills every place above and below", () => {
    const line = { left: 495, right: 505, top: 0, bottom: 800 };
    expect(placeNames([named(500, 400)], area, [line])).toEqual([
      { x: 520, y: 400, side: "right", align: "middle" },
    ]);
  });

  it("goes to the left when the right is taken too", () => {
    const line = { left: 495, right: 505, top: 0, bottom: 800 };
    const right = { left: 520, right: 630, top: 390, bottom: 410 };
    expect(placeNames([named(500, 400)], area, [line, right])).toEqual([
      { x: 480, y: 400, side: "left", align: "middle" },
    ]);
  });

  it("lets its short line cross a mark it mustn't cover, as long as the name itself doesn't", () => {
    const line = { left: 490, right: 510, top: 372, bottom: 380 };
    expect(placeNames([named(500, 400)], area, [line])).toEqual([
      { x: 500, y: 380, side: "above", align: "middle" },
    ]);
  });
});

describe("a name at a given place beside its outline", () => {
  it("meets the outline at its edge on that side", () => {
    const outline = { x: 500, y: 400, halfWidth: 30, halfHeight: 20 };
    expect(nameAt(outline, { side: "right", align: "middle" })).toEqual({
      x: 530,
      y: 400,
      side: "right",
      align: "middle",
    });
    expect(nameAt(outline, { side: "below", align: "start" })).toEqual({
      x: 500,
      y: 420,
      side: "below",
      align: "start",
    });
  });
});

describe("samePlace", () => {
  it("is the same side lined up the same way, or both left out", () => {
    const above = { side: "above", align: "middle" } as const;
    expect(samePlace(above, { ...above })).toBe(true);
    expect(samePlace(above, { ...above, align: "start" })).toBe(false);
    expect(samePlace(above, undefined)).toBe(false);
    expect(samePlace(undefined, undefined)).toBe(true);
  });
});
