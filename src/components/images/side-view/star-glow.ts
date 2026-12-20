/** Draws the side view's stars as light, as the 3D view draws them from Earth. */
import type { PhotographedStar } from "@/utils/stars";
import { coreAndHalo, lightOf, tint } from "../depth/star-light";

interface Star {
  /** Where the star is drawn, in pixels of the image. */
  x: number;
  y: number;
  magnitude: number;
  /** Gaia's blue minus red magnitude (BP − RP), in thousandths. */
  color: number;
}

// Light fainter than this would round to black in the image.
const FAINTEST = 1 / 255;

/**
 * The stars' light in an image `width` by `height` pixels, as red, green and
 * blue from 0 to 255 for each pixel, to add to whatever is behind it. Each
 * star looks as it does in the photograph drawn `pixelsPerPixel` times its
 * size.
 */
export function starGlow(
  stars: Star[],
  {
    photographed,
    pixelsPerPixel,
  }: {
    photographed: PhotographedStar;
    pixelsPerPixel: number;
  },
  width: number,
  height: number,
) {
  const sum = new Float32Array(width * height * 3);
  for (const { x, y, magnitude, color } of stars) {
    const [brightness, spread] = lightOf(photographed, magnitude);
    const spots = coreAndHalo(brightness, spread, pixelsPerPixel);
    const [r, g, b] = tint(color);
    const reach = Math.max(
      ...spots.map(
        ({ light, size }) =>
          size * Math.sqrt(2 * Math.log(Math.max(light / FAINTEST, 1))),
      ),
    );
    const left = Math.max(0, Math.floor(x - reach));
    const right = Math.min(width - 1, Math.ceil(x + reach));
    const top = Math.max(0, Math.floor(y - reach));
    const bottom = Math.min(height - 1, Math.ceil(y + reach));
    for (let row = top; row <= bottom; row++) {
      for (let column = left; column <= right; column++) {
        const r2 = (column + 0.5 - x) ** 2 + (row + 0.5 - y) ** 2;
        const profile = spots.reduce(
          (total, { light, size }) =>
            total + light * Math.exp(-r2 / (2 * size * size)),
          0,
        );
        // Light builds up toward white and stops there, as in the star
        // shader, and stars that overlap add their light.
        const shown = 1 - Math.exp(-profile);
        const at = (row * width + column) * 3;
        sum[at] += r * shown;
        sum[at + 1] += g * shown;
        sum[at + 2] += b * shown;
      }
    }
  }
  return Uint8Array.from(sum, (value) => Math.round(255 * Math.min(value, 1)));
}
