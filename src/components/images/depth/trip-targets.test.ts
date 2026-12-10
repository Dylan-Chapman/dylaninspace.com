import { describe, expect, it } from "vitest";
import { pairAt, type Target } from "./trip-targets";

const lines: Target = {
  pair: "lines-orion",
  runs: [
    [
      [0, 0],
      [100, 0],
      [100, 100],
    ],
  ],
  band: 10,
};
const star: Target = { pair: "star-rigel", star: [100, 100], reach: 8 };
const name: Target = {
  pair: "star-rigel",
  box: { left: 110, top: 90, right: 150, bottom: 104 },
};

describe("pairAt", () => {
  it("finds lines within half the band on either side of them", () => {
    expect(pairAt([50, 4], [lines])).toBe("lines-orion");
    expect(pairAt([50, -4], [lines])).toBe("lines-orion");
    expect(pairAt([104, 50], [lines])).toBe("lines-orion");
    expect(pairAt([50, 6], [lines])).toBeUndefined();
  });

  it("finds lines near their ends, but not past them", () => {
    expect(pairAt([-3, 0], [lines])).toBe("lines-orion");
    expect(pairAt([-6, 0], [lines])).toBeUndefined();
  });

  it("finds a star within its reach", () => {
    expect(pairAt([106, 104], [star])).toBe("star-rigel");
    expect(pairAt([108, 108], [star])).toBeUndefined();
  });

  it("finds a name anywhere in its box", () => {
    expect(pairAt([130, 97], [name])).toBe("star-rigel");
    expect(pairAt([130, 106], [name])).toBeUndefined();
  });

  it("takes the target drawn last when two overlap, as the one on top", () => {
    expect(pairAt([100, 96], [lines, star])).toBe("star-rigel");
    expect(pairAt([100, 96], [star, lines])).toBe("lines-orion");
  });

  it("finds nothing where nothing is", () => {
    expect(pairAt([300, 300], [lines, star, name])).toBeUndefined();
    expect(pairAt([0, 0], [])).toBeUndefined();
  });
});
