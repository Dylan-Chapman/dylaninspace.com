import { describe, expect, it } from "vitest";
import { dotAboveSky, standsOut, type Gray } from "./stands-out.ts";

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
  photograph((x, y) =>
    Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r ? value : undefined,
  );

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

describe("how far a point of light rises above the sky", () => {
  it("is measured from its brightest pixel, however few it covers", () => {
    expect(dotAboveSky(disc(20.5, 20.5, 0.5, 90), 20.5, 20.5, 1.6)).toBeCloseTo(
      70,
      -1,
    );
  });

  it("finds a point whose brightest pixel is near the edge of the spot", () => {
    // The pixel's middle is at 21.5, 20.5, which is 1.5 pixels away.
    const point = disc(21.5, 20.5, 0.5, 90);
    expect(dotAboveSky(point, 20, 20.5, 1.6)).toBeCloseTo(70, -1);
  });

  it("is nothing under a star whose white middle covers it", () => {
    expect(dotAboveSky(disc(20, 20, 6, 255), 20, 20, 1.6)).toBe(0);
  });

  it("is next to nothing on plain sky", () => {
    const sky = photograph(() => undefined);
    expect(dotAboveSky(sky, 20, 20, 1.6)).toBeLessThan(5);
  });

  it("is nothing on the edge of a brighter star's light", () => {
    const star = photograph((x, y) => {
      const away = Math.hypot(x - 23, y - 20);
      return away <= 3 ? 250 - away * 60 : undefined;
    });
    expect(dotAboveSky(star, 20, 20, 1.6)).toBe(0);
  });

  it("isn't fooled by a separate star in the ring of sky around it", () => {
    const star = disc(27, 20, 1, 255);
    expect(dotAboveSky(star, 20, 20, 1.6)).toBeLessThan(5);
  });
});
