import { describe, expect, it } from "vitest";
import { STRETCH } from "../../src/utils/stars.ts";
import { measurePhotographedStar, type RgbImage } from "./photographed-star.ts";

const width = 400;
const height = 300;
// A dim nebula behind every star.
const BEHIND = 40;

// A photograph of stars drawn as round blurs, `peak` light at the middle of
// a star of magnitude 13 and `blur` pixels wide, over the starless
// photograph. Fainter stars are drawn as the 3D view draws them.
function photographOf(
  stars: { x: number; y: number; magnitude: number }[],
  peak: number,
  blur: number,
  behind = BEHIND,
): RgbImage {
  const data = new Uint8Array(width * height * 3).fill(behind);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let light = 0;
      for (const star of stars) {
        const r2 = (x + 0.5 - star.x) ** 2 + (y + 0.5 - star.y) ** 2;
        const fainter = 10 ** (-0.4 * STRETCH * (star.magnitude - 13));
        light += peak * fainter * Math.exp(-r2 / (2 * blur * blur));
      }
      const filled = 1 - Math.exp(-light);
      data.fill(
        Math.round(behind + filled * (255 - behind)),
        (y * width + x) * 3,
        (y * width + x + 1) * 3,
      );
    }
  }
  return { data, info: { width, height } };
}

const starlessOf = (behind: number): RgbImage => ({
  data: new Uint8Array(width * height * 3).fill(behind),
  info: { width, height },
});
const starless = starlessOf(BEHIND);

// Thirty stars of magnitude 13 on a grid, well apart.
const grid = Array.from({ length: 30 }, (_, i) => ({
  x: 30.5 + (i % 6) * 60,
  y: 30.5 + Math.floor(i / 6) * 55,
  magnitude: 13,
}));

// Each test measures whole photographs, which takes about a second alone but
// over five seconds while the full test run fills every core.
describe(
  "how the photograph shows a star of magnitude 13",
  { timeout: 20_000 },
  () => {
    it("measures a star's brightest pixel and how far its light spreads", () => {
      const measured = measurePhotographedStar(
        photographOf(grid, 0.8, 1.5),
        starless,
        grid,
      );
      expect(measured?.magnitude).toBe(13);
      expect(measured?.photographed.peak).toBeCloseTo(0.8, 1);
      // A round blur's light, summed, fills 2π times its width squared.
      expect(measured?.photographed.spread).toBeCloseTo(
        2 * Math.PI * 1.5 ** 2,
        0,
      );
    });

    it("measures fainter stars when those of magnitude 13 have white middles, scaling their light up", () => {
      const fainter = grid.map((star) => ({
        x: star.x + 30,
        y: star.y + 27,
        magnitude: 14,
      }));
      const stars = [...grid, ...fainter];
      const measured = measurePhotographedStar(
        photographOf(stars, 6, 1.5),
        starless,
        stars,
      );
      expect(measured?.magnitude).toBe(14);
      expect(measured?.photographed.peak).toBeCloseTo(6, 0);
      expect(measured?.clipped).toBe(false);
    });

    it("keeps the stars of magnitude 13, saying they're clipped, when too few fainter stars can be measured", () => {
      const fainter = grid.slice(0, 10).map((star) => ({
        x: star.x + 30,
        y: star.y + 27,
        magnitude: 14,
      }));
      const stars = [...grid, ...fainter];
      const measured = measurePhotographedStar(
        photographOf(stars, 6, 1.5),
        starless,
        stars,
      );
      expect(measured?.magnitude).toBe(13);
      expect(measured?.clipped).toBe(true);
    });

    it("doesn't count a star's middle as white where the starless photograph is already white", () => {
      const measured = measurePhotographedStar(
        photographOf(grid, 0.8, 1.5, 252),
        starlessOf(252),
        grid,
      );
      expect(measured?.magnitude).toBe(13);
      expect(measured?.clipped).toBe(false);
    });

    it("measures more spread on a photograph with wider stars", () => {
      const sharp = measurePhotographedStar(
        photographOf(grid, 0.8, 1),
        starless,
        grid,
      );
      const soft = measurePhotographedStar(
        photographOf(grid, 0.8, 2),
        starless,
        grid,
      );
      expect(soft!.photographed.spread).toBeGreaterThan(
        sharp!.photographed.spread,
      );
    });

    it("leaves out a star with a bright neighbor, whose light would be counted with its own", () => {
      const neighbors = grid.map((star) => ({
        x: star.x + 6,
        y: star.y,
        magnitude: 12,
      }));
      const photograph = photographOf([...grid, ...neighbors], 0.8, 1.5);
      expect(
        measurePhotographedStar(photograph, starless, [...neighbors, ...grid]),
      ).toBeUndefined();
    });

    it("measures nothing when too few stars are near magnitude 13", () => {
      const few = grid.slice(0, 10);
      expect(
        measurePhotographedStar(photographOf(few, 0.8, 1.5), starless, few),
      ).toBeUndefined();
    });
  },
);
