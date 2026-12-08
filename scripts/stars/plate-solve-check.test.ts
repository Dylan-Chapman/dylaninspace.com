import { describe, expect, it } from "vitest";
import { checkPlateSolve, type GrayImage } from "./plate-solve-check.ts";

const SIZE = 40;
const NEBULA = 30;

/** A dark photograph 40 pixels square with a star centered on each pixel given. */
function photograph(...stars: [number, number][]): GrayImage {
  const data = new Uint8Array(SIZE * SIZE).fill(NEBULA);
  for (const [cx, cy] of stars) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const light = dx === 0 && dy === 0 ? 200 : dx && dy ? 40 : 100;
        data[(cy + dy) * SIZE + cx + dx] = NEBULA + light;
      }
    }
  }
  return { data, info: { width: SIZE, height: SIZE } };
}

// Pixels are counted as the plate solve counts them, so the middle of the
// pixel at column 12 is at x = 12.5.
const at = (cx: number, cy: number, magnitude = 12) => ({
  x: cx + 0.5,
  y: cy + 0.5,
  magnitude,
});

describe("checkPlateSolve", () => {
  it("finds a star where the plate solve puts it", () => {
    const check = checkPlateSolve(photograph([12, 15]), [at(12, 15)]);
    expect(check).toEqual({ looked: 1, measured: 1, close: 1, median: 0 });
  });

  it("finds a star 3 pixels from where the plate solve puts it, which isn't close", () => {
    const check = checkPlateSolve(photograph([15, 15]), [at(12, 15)]);
    expect(check.measured).toBe(1);
    expect(check.close).toBe(0);
    expect(check.median).toBeGreaterThan(2);
  });

  it("gives the offset that half the measured stars are within", () => {
    const check = checkPlateSolve(photograph([10, 10], [20, 20], [30, 30]), [
      at(10, 10),
      at(20, 20),
      at(27, 30),
    ]);
    expect(check).toMatchObject({ measured: 3, close: 2, median: 0 });
  });

  it("looks only at stars from magnitude 11 to 13.5", () => {
    const check = checkPlateSolve(photograph([10, 10], [20, 20], [30, 30]), [
      at(10, 10, 10.9),
      at(20, 20, 11),
      at(30, 30, 13.6),
    ]);
    expect(check.looked).toBe(1);
  });

  it("skips a star too near the edge to measure", () => {
    const check = checkPlateSolve(photograph([3, 20]), [at(3, 20)]);
    expect(check.looked).toBe(0);
  });

  it("doesn't count a star that doesn't stand out from the nebula around it", () => {
    const check = checkPlateSolve(photograph(), [at(20, 20)]);
    expect(check).toEqual({
      looked: 1,
      measured: 0,
      close: 0,
      median: undefined,
    });
  });
});
