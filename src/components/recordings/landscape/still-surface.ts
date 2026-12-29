/** Finds which sound shows at each pixel of a still landscape, without a browser. */
import { cameraFor, sizeFor, VIEWS } from "./camera";
import { risenAt } from "./rise";
import { soundIn, type SoundGrid } from "./sound-grid";
import { endsAt, heightOf } from "./surface";

const POINTS_ACROSS = 401;
// Lower than in the viewer, since nothing is under its front edge.
const ROOM = { above: 0.04, below: 0.015, belowCorners: 0.015 };

/** What shows at each pixel, row by row. */
export interface Surface {
  /** One over how far away it is, or 0 where only the sky shows. */
  nearness: Float32Array;
  frequency: Float32Array;
  time: Float32Array;
}

interface Corner {
  x: number;
  y: number;
  nearness: number;
  frequency: number;
  time: number;
}

/** The stretch of a recording a still landscape shows, which is all of it. */
export const wholeOf = (seconds: number) => ({
  edge: seconds,
  span: seconds,
  running: 0,
});

/** The view a still landscape of this shape is drawn from. */
export function stillView(aspect: number) {
  const size = sizeFor(aspect, VIEWS.front.turn, ROOM);
  return { size, camera: cameraFor(VIEWS.front, aspect, ROOM) };
}

/** The nearest part of the landscape at each pixel of a drawing. */
export function surfaceSeen(
  grid: SoundGrid,
  seconds: number,
  { width, height }: { width: number; height: number },
): Surface {
  const { size, camera } = stillView(width / height);
  const whole = wholeOf(seconds);
  const cornerAt = (point: number, column: number): Corner => {
    const frequency = point / (POINTS_ACROSS - 1);
    const time = Math.min(seconds, column * grid.step);
    const loud = soundIn(grid, frequency, time);
    const x = (frequency * 2 - 1) * size[0];
    const risen = risenAt(time, whole) * endsAt(frequency);
    const y = heightOf(loud) * risen * size[1];
    const z = ((2 * time) / seconds - 1) * size[2];
    const row = (i: number) =>
      camera[i] * x + camera[4 + i] * y + camera[8 + i] * z + camera[12 + i];
    const nearness = 1 / row(3);
    return {
      x: (0.5 + (row(0) * nearness) / 2) * width,
      y: (0.5 - (row(1) * nearness) / 2) * height,
      nearness,
      frequency,
      time,
    };
  };

  const pixels = width * height;
  const surface = {
    nearness: new Float32Array(pixels),
    frequency: new Float32Array(pixels),
    time: new Float32Array(pixels),
  };
  const columns = Math.ceil(seconds / grid.step) + 1;
  const columnAt = (column: number) =>
    Array.from({ length: POINTS_ACROSS }, (_, point) =>
      cornerAt(point, column),
    );
  let behind = columnAt(0);
  for (let column = 1; column < columns; column++) {
    const front = columnAt(column);
    for (let point = 1; point < POINTS_ACROSS; point++) {
      const [a, b] = [behind[point - 1], behind[point]];
      const [c, d] = [front[point - 1], front[point]];
      fillTriangle(surface, width, height, a, b, c);
      fillTriangle(surface, width, height, b, d, c);
    }
    behind = front;
  }
  return surface;
}

/** Puts a triangle in every pixel whose middle it covers, unless something nearer is there. */
function fillTriangle(
  surface: Surface,
  width: number,
  height: number,
  a: Corner,
  b: Corner,
  c: Corner,
) {
  const area = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  if (area === 0) return;
  const left = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x) - 0.5));
  const right = Math.min(width - 1, Math.max(a.x, b.x, c.x) - 0.5);
  const top = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y) - 0.5));
  const bottom = Math.min(height - 1, Math.max(a.y, b.y, c.y) - 0.5);
  for (let row = top; row <= bottom; row++) {
    for (let column = left; column <= right; column++) {
      const x = column + 0.5;
      const y = row + 0.5;
      const ofA = ((b.x - x) * (c.y - y) - (b.y - y) * (c.x - x)) / area;
      const ofB = ((c.x - x) * (a.y - y) - (c.y - y) * (a.x - x)) / area;
      const ofC = 1 - ofA - ofB;
      if (ofA < 0 || ofB < 0 || ofC < 0) continue;
      // Nearness changes evenly across the screen, which distance doesn't.
      const nearA = ofA * a.nearness;
      const nearB = ofB * b.nearness;
      const nearC = ofC * c.nearness;
      const nearness = nearA + nearB + nearC;
      const pixel = row * width + column;
      if (nearness <= surface.nearness[pixel]) continue;
      surface.nearness[pixel] = nearness;
      surface.frequency[pixel] =
        (nearA * a.frequency + nearB * b.frequency + nearC * c.frequency) /
        nearness;
      surface.time[pixel] =
        (nearA * a.time + nearB * b.time + nearC * c.time) / nearness;
    }
  }
}
