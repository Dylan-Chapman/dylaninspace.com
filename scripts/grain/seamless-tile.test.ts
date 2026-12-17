import { describe, expect, it } from "vitest";
import { seamlessTile } from "./seamless-tile.ts";

const SIZE = 12;
const TILE = 8;

type Pixel = [number, number, number, number];

/** An RGBA image SIZE pixels square, with each pixel set from its position. */
function drawing(pixel: (x: number, y: number) => Pixel): Uint8Array {
  const image = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) image.set(pixel(x, y), (y * SIZE + x) * 4);
  }
  return image;
}

const at = (image: Uint8Array, width: number, x: number, y: number) => [
  ...image.subarray((y * width + x) * 4, (y * width + x) * 4 + 4),
];

const gray = 200;
const red = [255, 0, 0];
const blue = [0, 0, 255];
const withOpacity = ([r, g, b]: number[], alpha: number): Pixel => [
  r,
  g,
  b,
  alpha,
];

describe("seamlessTile", () => {
  it("makes the right edge meet the left edge as smoothly as the pixels inside", () => {
    const tile = seamlessTile(
      drawing((x) => [gray, gray, gray, x * 10]),
      SIZE,
      TILE,
    );
    const opacities = Array.from(
      { length: TILE },
      (_, x) => at(tile, TILE, x, 0)[3],
    );
    expect(opacities).toEqual([80, 70, 60, 50, 40, 50, 60, 70]);
  });

  it("makes the bottom edge meet the top edge as smoothly as the pixels inside", () => {
    const tile = seamlessTile(
      drawing((_, y) => [gray, gray, gray, y * 10]),
      SIZE,
      TILE,
    );
    const opacities = Array.from(
      { length: TILE },
      (_, y) => at(tile, TILE, 0, y)[3],
    );
    expect(opacities).toEqual([80, 70, 60, 50, 40, 50, 60, 70]);
  });

  it("leaves pixels outside the faded strips as they were drawn", () => {
    const image = drawing((x, y) => [
      x * 20,
      y * 20,
      100,
      ((x * 7 + y * 13) % 50) + 1,
    ]);
    const tile = seamlessTile(image, SIZE, TILE);
    for (let y = SIZE - TILE; y < TILE; y++) {
      for (let x = SIZE - TILE; x < TILE; x++) {
        expect(at(tile, TILE, x, y)).toEqual(at(image, SIZE, x, y));
      }
    }
  });

  it("gives faded pixels only colors the drawing used at the same opacity", () => {
    const tile = seamlessTile(
      drawing((x) => withOpacity(x < SIZE / 2 ? red : blue, 20)),
      SIZE,
      TILE,
    );
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        expect([red, blue]).toContainEqual(at(tile, TILE, x, y).slice(0, 3));
      }
    }
  });

  it("keeps a clear pixel from tinting the one it fades into", () => {
    const tile = seamlessTile(
      drawing((x) => (x < TILE ? withOpacity(red, 100) : withOpacity(blue, 0))),
      SIZE,
      TILE,
    );
    for (let x = 1; x < SIZE - TILE; x++) {
      expect(at(tile, TILE, x, TILE - 1)).toEqual([255, 0, 0, (x / 4) * 100]);
    }
  });
});
