import { describe, expect, it } from "vitest";
import { isInside, shareInside } from "./outline";

const diamond: [number, number][] = [
  [10, 0],
  [20, 10],
  [10, 20],
  [0, 10],
];
const square: [number, number][] = [
  [0, 0],
  [10, 0],
  [10, 10],
  [0, 10],
];

describe("isInside", () => {
  it("finds points inside an outline", () => {
    expect(isInside([10, 10], diamond)).toBe(true);
    expect(isInside([4, 10], diamond)).toBe(true);
  });

  it("finds points outside it, even inside the box around it", () => {
    expect(isInside([2, 2], diamond)).toBe(false);
    expect(isInside([30, 10], diamond)).toBe(false);
  });
});

describe("shareInside", () => {
  it("is none for a box clear of the outline, and all for one within it", () => {
    expect(
      shareInside({ left: 20, right: 30, top: 0, bottom: 4 }, square),
    ).toBe(0);
    expect(shareInside({ left: 2, right: 8, top: 2, bottom: 6 }, square)).toBe(
      1,
    );
  });

  it("is the part of a box that crosses into the outline", () => {
    expect(shareInside({ left: 5, right: 15, top: 2, bottom: 6 }, square)).toBe(
      0.5,
    );
    expect(
      shareInside({ left: 7.5, right: 17.5, top: 2, bottom: 6 }, square),
    ).toBe(0.25);
  });
});
