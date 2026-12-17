import { describe, expect, it } from "vitest";
import { lineNearStar } from "./line-near-star";

const star = { x: 500, y: 400 };
const near = { from: 20, to: 100, half: 5 };
const middles = (boxes: ReturnType<typeof lineNearStar>) =>
  boxes.map(({ left, top }) => [left + 5, top + 5]);

describe("the stretch of a chosen star's line that names keep clear of", () => {
  it("covers the line every few pixels, between the ring and a little way out", () => {
    const line = [
      { x: 500, y: 200 },
      { x: 500, y: 600 },
    ];
    const ys = middles(lineNearStar(line, star, near)).map(([, y]) => y);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(300);
    expect(Math.max(...ys)).toBeLessThanOrEqual(500);
    expect(ys.some((y) => Math.abs(y - star.y) < 20)).toBe(false);
    expect(ys.length).toBeGreaterThan(30);
  });

  it("follows the line through each of its points", () => {
    const bent = [
      { x: 500, y: 400 },
      { x: 560, y: 400 },
      { x: 560, y: 340 },
    ];
    const boxes = middles(lineNearStar(bent, star, near));
    expect(boxes).toContainEqual([560, 400]);
    expect(boxes).toContainEqual([560, 340]);
  });

  it("leaves a gap where a point isn't on the stage", () => {
    const broken = [
      { x: 520, y: 400 },
      { x: NaN, y: NaN },
      { x: 580, y: 400 },
    ];
    expect(lineNearStar(broken, star, near)).toEqual([]);
  });

  it("is empty for a line that shrinks to a point, as seen from Earth", () => {
    const point = [star, star, star];
    expect(lineNearStar(point, star, near)).toEqual([]);
  });

  it("walks only the part near the star of a piece that runs far past the stage", () => {
    const long = [
      { x: 500, y: -1e7 },
      { x: 500, y: 1e7 },
    ];
    const boxes = lineNearStar(long, star, near);
    expect(boxes.length).toBeGreaterThan(30);
    expect(boxes.length).toBeLessThan(50);
  });
});
