import { describe, expect, it } from "vitest";
import { cameraFor, roomIn, sizeFor, VIEWS } from "../landscape/camera";
import type { Loudness } from "../landscape/loudness";
import type { Moment } from "../landscape/renderer";
import { landscapeSurface } from "./pointing";

const VIEW = { width: 1280, height: 640 };
const COLUMNS = 1000;
const ROWS = 200;

/** Twenty seconds with a short sound at each time, in seconds, and frequency, as a share of those shown. */
function sounds(...all: { time: number; frequency: number; value: number }[]) {
  const loudness: Loudness = {
    columns: COLUMNS,
    rows: ROWS,
    columnsPerSecond: 50,
    values: new Uint8Array(COLUMNS * ROWS),
  };
  for (const { time, frequency, value } of all) {
    const [column, row] = [time * 50, (1 - frequency) * ROWS].map(Math.floor);
    for (let x = -4; x <= 4; x++)
      for (let y = -3; y <= 3; y++)
        loudness.values[(row + y) * COLUMNS + column + x] =
          value - 12 * (Math.abs(x) + Math.abs(y));
  }
  return landscapeSurface(loudness);
}

/** The last nine seconds before 15 seconds in, seen from the front or the side. */
function seenFrom(name: keyof typeof VIEWS): Moment {
  const aspect = VIEW.width / VIEW.height;
  const room = roomIn(VIEW.height, true);
  const size = sizeFor(aspect, VIEWS[name].turn, room);
  return {
    angles: VIEWS[name],
    camera: cameraFor(VIEWS[name], aspect, size, room),
    size,
    edge: 15,
    span: 9,
    playing: 15,
    running: 1,
    frequencies: { low: 0, high: 1 },
  };
}

const chirp = { time: 11.01, frequency: 0.6, value: 220 };

describe.each(["front", "side"] as const)("from the %s", (name) => {
  const moment = seenFrom(name);

  it("finds the point on the ground at a place in the view", () => {
    const surface = sounds();
    const point = { time: 9.5, frequency: 0.3 };
    const place = surface.placeOf(point, moment, VIEW);
    const found = surface.pointAt(place, moment, VIEW)!;
    expect(found.time).toBeCloseTo(9.5, 1);
    expect(found.frequency).toBeCloseTo(0.3, 1);
  });

  it("goes to the top of a sound pointed at just beside its tip", () => {
    const surface = sounds(chirp);
    const { x, y } = surface.placeOf(chirp, moment, VIEW);
    const found = surface.soundNear({ x: x + 6, y: y - 6 }, moment, VIEW)!;
    expect(found.time).toBeCloseTo(chirp.time, 1);
    expect(found.frequency).toBeCloseTo(chirp.frequency, 1);
  });
});

it("finds the sound in front rather than one it hides", () => {
  const moment = seenFrom("front");
  const behind = { ...chirp, time: 9.51, value: 90 };
  const surface = sounds({ ...chirp, value: 250 }, behind);
  const place = surface.placeOf(behind, moment, VIEW);
  const found = surface.soundNear(place, moment, VIEW)!;
  expect(found.time).toBeCloseTo(chirp.time, 1);
});

it.each([
  { end: "start", time: 0, loudAt: 0.1 },
  { end: "end", time: 20, loudAt: 19.9 },
])("puts the $end of a whole recording on the ground, however loud", (at) => {
  const moment = { ...seenFrom("front"), edge: 20, span: 20, running: 0 };
  const surface = sounds({ ...chirp, time: at.loudAt });
  const point = { time: at.time, frequency: chirp.frequency };
  const place = surface.placeOf(point, moment, VIEW);
  expect(place.y).toBeCloseTo(surface.placeOf(point, moment, VIEW, 0).y);
});

it("finds nothing in the sky", () => {
  const place = { x: 640, y: 10 };
  expect(sounds().soundNear(place, seenFrom("front"), VIEW)).toBeUndefined();
});
