import { describe, expect, it } from "vitest";
import { starGlow } from "./star-glow";

const look = { photographed: { peak: 1, spread: 30 }, pixelsPerPixel: 1 };
const pixel = (image: Uint8Array, width: number, x: number, y: number) =>
  Array.from(image.subarray((y * width + x) * 3, (y * width + x) * 3 + 3));
const star = { x: 10.5, y: 10.5, magnitude: 12, color: 0 };

describe("starGlow", () => {
  it("is brightest at the star and fades away from it", () => {
    const image = starGlow([star], look, 21, 21);
    const [middle] = pixel(image, 21, 10, 10);
    const [near] = pixel(image, 21, 12, 10);
    const [far] = pixel(image, 21, 18, 10);
    expect(middle).toBeGreaterThan(near);
    expect(near).toBeGreaterThan(far);
  });

  it("draws a brighter star with more light", () => {
    const faint = starGlow([star], look, 21, 21);
    const bright = starGlow([{ ...star, magnitude: 9 }], look, 21, 21);
    expect(pixel(bright, 21, 12, 10)[0]).toBeGreaterThan(
      pixel(faint, 21, 12, 10)[0],
    );
  });

  it("tints a red star orange and a hot star blue-white", () => {
    const red = starGlow([{ ...star, color: 3000 }], look, 21, 21);
    const hot = starGlow([{ ...star, color: -300 }], look, 21, 21);
    const [rr, , rb] = pixel(red, 21, 11, 10);
    const [hr, , hb] = pixel(hot, 21, 11, 10);
    expect(rr).toBeGreaterThan(rb);
    expect(hb).toBeGreaterThan(hr);
  });

  it("adds the light of stars that overlap, up to white", () => {
    const one = starGlow([star], look, 21, 21);
    const many = starGlow(Array(50).fill(star), look, 21, 21);
    expect(pixel(many, 21, 13, 10)[0]).toBeGreaterThan(
      pixel(one, 21, 13, 10)[0],
    );
    expect(Math.max(...many)).toBe(255);
  });

  it("leaves out light past the image's edges", () => {
    const image = starGlow([{ ...star, x: -0.5, y: 20 }], look, 21, 21);
    expect(image).toHaveLength(21 * 21 * 3);
    expect(pixel(image, 21, 0, 20)[0]).toBeGreaterThan(0);
  });
});

it("draws stars smaller and fainter in a photograph drawn smaller", () => {
  const full = starGlow([star], look, 21, 21);
  const small = starGlow([star], { ...look, pixelsPerPixel: 0.2 }, 21, 21);
  expect(pixel(small, 21, 10, 10)[0]).toBeLessThan(pixel(full, 21, 10, 10)[0]);
  expect(pixel(small, 21, 12, 10)[0]).toBeLessThan(pixel(full, 21, 12, 10)[0]);
});
