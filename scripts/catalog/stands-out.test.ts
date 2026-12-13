import { describe, expect, it } from "vitest";
import { standsOut, type Gray } from "./stands-out.ts";

// A photograph 41 by 41 pixels of sky at 20 that varies by a step either
// way, with whatever `paint` draws over it.
function photograph(paint: (x: number, y: number) => number | undefined): Gray {
  const width = 41;
  const height = 41;
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      data[y * width + x] = paint(x, y) ?? 20 + ((x * 7 + y * 13) % 3) - 1;
  return { data, width, height };
}
const disc = (cx: number, cy: number, r: number, value: number) =>
  photograph((x, y) => (Math.hypot(x - cx, y - cy) <= r ? value : undefined));

describe("how clearly something shows against the sky", () => {
  it("doesn't stand out on plain sky", () => {
    expect(
      standsOut(
        photograph(() => undefined),
        20,
        20,
        3,
      ),
    ).toBeLessThan(2);
  });

  it("stands out where there's a faint glow a few steps above the sky", () => {
    expect(standsOut(disc(20, 20, 3, 24), 20, 20, 3)).toBeGreaterThan(5);
  });

  it("isn't fooled by a bright star in the ring of sky around it", () => {
    const star = disc(28, 20, 2, 255);
    expect(standsOut(star, 20, 20, 3)).toBeLessThan(2);
  });

  it("isn't fooled by a star that covers only part of the spot", () => {
    const star = disc(21, 20, 1, 255);
    expect(standsOut(star, 20, 20, 3)).toBeLessThan(5);
  });

  it("finds nothing past the photograph's edges", () => {
    expect(
      standsOut(
        photograph(() => undefined),
        -50,
        -50,
        3,
      ),
    ).toBe(0);
  });
});
