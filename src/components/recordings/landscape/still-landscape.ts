/** Draws a whole recording as a still landscape, without a browser, for the preview on its page. */
import { cameraFor, onScreen, sizeFor, VIEWS, type Point } from "./camera";
import { loudestAtLines, type Loudness } from "./loudness";
import { endsAt, heightOf, lightOf } from "./surface";

const LINES = 150;
const MOST_POINTS_ACROSS = 720;
// Lower than in the viewer, since nothing is under its front edge.
const ROOM = { above: 0.04, below: 0.015 };

/** A drawing's size in pixels, and how quickly its lines fade to their sides. */
export interface Shape {
  width: number;
  height: number;
  softness: number;
}

/**
 * The preview's shapes: one that fits a laptop's first screen with the title
 * under it, and one for a screen held upright. Its lines are softer, since a
 * phone shows it smaller.
 */
export const PREVIEW_SHAPES = {
  wide: { width: 2400, height: 940, softness: 1 },
  narrow: { width: 1200, height: 1200, softness: 1.6 },
} satisfies Record<string, Shape>;

export type PreviewShape = keyof typeof PREVIEW_SHAPES;

/** Where a sound lands in the drawing, as shares of its width and height from the top left. */
export function placeIn({ width, height }: Shape) {
  const aspect = width / height;
  const size = sizeFor(aspect, VIEWS.front.turn, ROOM);
  const camera = cameraFor(VIEWS.front, aspect, size, ROOM);
  return ([x, y, z]: Point) =>
    onScreen(camera, [x * size[0], y * size[1], z * size[2]]);
}

/**
 * How much light is at each pixel, from 0 to 255, row by row. Lines are drawn
 * from the nearest back, keeping the highest place reached so far in each
 * column of pixels. Seen from the front, only what rises above that shows, so
 * near ridges hide the ones behind them.
 */
export function stillLandscape(
  loudness: Loudness,
  seconds: number,
  shape: Shape,
) {
  const { width, height, softness } = shape;
  const reach = softness * 3;
  const pointsAcross = Math.min(MOST_POINTS_ACROSS, width);
  const place = placeIn(shape);
  const { lines, rows, values } = loudestAtLines(loudness, seconds / LINES);
  const light = new Float32Array(width * height);
  const horizon = new Float32Array(width).fill(height);

  const loudAt = (line: number, frequency: number) => {
    const row = Math.min(rows - 1, Math.max(0, (1 - frequency) * rows - 0.5));
    const above = Math.floor(row);
    const under = Math.min(rows - 1, above + 1);
    const [a, b] = [above, under].map((r) => values[r * lines + line] / 255);
    return a + (b - a) * (row - above);
  };

  for (let line = LINES; line >= 0; line--) {
    const points = Array.from({ length: pointsAcross }, (_, i) => {
      const frequency = i / (pointsAcross - 1);
      const loud = loudAt(line, frequency);
      const { left, top } = place([
        frequency * 2 - 1,
        heightOf(loud) * endsAt(frequency),
        (line / LINES) * 2 - 1,
      ]);
      return {
        x: left * width,
        y: top * height,
        light: lightOf(loud, frequency),
      };
    });

    const drawn = new Map<number, number>();
    const reached = new Float32Array(width).fill(height);
    for (let i = 1; i < points.length; i++) {
      const [from, to] = [points[i - 1], points[i]];
      const [across, down] = [to.x - from.x, to.y - from.y];
      const squared = across * across + down * down;
      const firstX = Math.max(0, Math.floor(from.x - reach));
      const lastX = Math.min(width - 1, Math.ceil(to.x + reach));
      const firstY = Math.max(0, Math.floor(Math.min(from.y, to.y) - reach));
      const lastY = Math.min(
        height - 1,
        Math.ceil(Math.max(from.y, to.y) + reach),
      );
      for (let x = firstX; x <= lastX; x++) {
        const middle = x + 0.5;
        if (middle >= from.x && middle <= to.x) {
          const y = from.y + (down * (middle - from.x)) / across;
          reached[x] = Math.min(reached[x], y);
        }
        for (let y = firstY; y <= lastY; y++) {
          const showing = horizon[x] - y;
          if (showing <= 0) continue;
          const along =
            ((middle - from.x) * across + (y + 0.5 - from.y) * down) / squared;
          const share = Math.min(1, Math.max(0, along));
          const off = Math.hypot(
            middle - from.x - share * across,
            y + 0.5 - from.y - share * down,
          );
          const amount =
            (from.light + (to.light - from.light) * share) *
            Math.min(1, showing) *
            Math.exp(-0.5 * (off / softness) ** 2);
          const pixel = y * width + x;
          if (amount > (drawn.get(pixel) ?? 0)) drawn.set(pixel, amount);
        }
      }
    }
    for (const [pixel, amount] of drawn) {
      light[pixel] += amount * (1 - light[pixel]);
    }
    reached.forEach((y, x) => (horizon[x] = Math.min(horizon[x], y)));
  }
  return Uint8Array.from(light, (amount) => Math.round(amount * 255));
}
