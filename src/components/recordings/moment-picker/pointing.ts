/** Finds the sound under the pointer in the landscape, and where a sound stands in the view. */
import { onScreen, type Point } from "../landscape/camera";
import { loudestNear, type SoundPoint } from "../landscape/loudest-near";
import { loudestAtLines, type Loudness } from "../landscape/loudness";
import type { Moment } from "../landscape/renderer";
import { endsAt, heightOf } from "../landscape/surface";

/** A place in the view, in pixels from its top left. */
export interface Place {
  x: number;
  y: number;
}

export interface ViewSize {
  width: number;
  height: number;
}

// As far apart as the lines the landscape shows up close.
const SECONDS_PER_LINE = 0.05;
// How far apart to look along the line of sight, in the landscape's own units.
const SIGHT_STEP = 0.012;
const SNAP_PIXELS = 14;
const SNAP_STEP = 2;
// What's seen is the near side of a sound, a little before its loudest.
const TOP_REACH = { time: 0.1, frequency: 0.015 };

export function landscapeSurface(loudness: Loudness) {
  const { lines, rows, values } = loudestAtLines(loudness, SECONDS_PER_LINE);
  const loudAt = (row: number, line: number) =>
    values[
      Math.min(rows - 1, Math.max(0, row)) * lines +
        Math.min(lines - 1, Math.max(0, line))
    ] / 255;

  /** How high the landscape is drawn at a point, from 0 to 1. */
  function heightAt({ time, frequency }: SoundPoint, { edge }: Moment) {
    const line = time / SECONDS_PER_LINE;
    const row = (1 - frequency) * rows - 0.5;
    const [left, top] = [Math.floor(line), Math.floor(row)];
    const [across, down] = [line - left, row - top];
    const loud =
      (loudAt(top, left) * (1 - across) + loudAt(top, left + 1) * across) *
        (1 - down) +
      (loudAt(top + 1, left) * (1 - across) +
        loudAt(top + 1, left + 1) * across) *
        down;
    // New sounds rise over a quarter of a second at the near edge.
    const risen = Math.min(1, Math.max(0, (edge - time) / 0.25));
    return heightOf(loud) * endsAt(frequency) * risen * risen * (3 - 2 * risen);
  }

  /** Where a point on the landscape is in the view, or one at another height over it. */
  function placeOf(
    point: SoundPoint,
    moment: Moment,
    view: ViewSize,
    height = heightAt(point, moment),
  ): Place {
    const { camera, size, edge, span } = moment;
    const { left, top } = onScreen(camera, [
      (point.frequency * 2 - 1) * size[0],
      height * size[1],
      (1 - (2 * (edge - point.time)) / span) * size[2],
    ]);
    return { x: left * view.width, y: top * view.height };
  }

  /** The nearest point of the landscape at a place in the view, if there's any. */
  function pointAt(place: Place, moment: Moment, view: ViewSize) {
    const { size, edge, span } = moment;
    const sight = sightThrough(place, moment, view);
    const [from, to] = insideBox(sight, size);
    const steps = Math.ceil(((to - from) * lengthOf(sight.along)) / SIGHT_STEP);
    for (let i = 0; i <= steps; i++) {
      const [x, y, z] = pointAlong(sight, from + ((to - from) * i) / steps);
      const point = {
        time: edge - ((1 - z / size[2]) / 2) * span,
        frequency: (x / size[0] + 1) / 2,
      };
      if (y <= heightAt(point, moment) * size[1] + 1e-6)
        return point.time >= 0 ? point : undefined;
    }
    return undefined;
  }

  /** The top of the highest sound that can be seen close to a place in the view, if there's any. */
  function soundNear(place: Place, moment: Moment, view: ViewSize) {
    let highest: { point: SoundPoint; height: number } | undefined;
    for (let x = -SNAP_PIXELS; x <= SNAP_PIXELS; x += SNAP_STEP) {
      for (let y = -SNAP_PIXELS; y <= SNAP_PIXELS; y += SNAP_STEP) {
        if (Math.hypot(x, y) > SNAP_PIXELS) continue;
        const near = { x: place.x + x, y: place.y + y };
        const point = pointAt(near, moment, view);
        if (!point) continue;
        const height = heightAt(point, moment);
        if (!highest || height > highest.height) highest = { point, height };
      }
    }
    if (!highest) return undefined;
    const { time, frequency } = loudestNear(loudness, highest.point, TOP_REACH);
    return { time, frequency };
  }

  return { placeOf, pointAt, soundNear };
}

/** A line of sight, from the reader's eye. */
interface Sight {
  eye: Point;
  along: Point;
}

const lengthOf = (along: Point) => Math.hypot(...along);

const pointAlong = ({ eye, along }: Sight, share: number) =>
  eye.map((from, axis) => from + along[axis] * share) as Point;

/** The line of sight through a place in the view. */
function sightThrough(
  { x, y }: Place,
  { camera }: Moment,
  { width, height }: ViewSize,
): Sight {
  const [right, up] = [(x / width) * 2 - 1, 1 - (y / height) * 2];
  // The camera's rows for across, up and away from the eye.
  const rows = [0, 1, 3].map((row): Point => [
    camera[row],
    camera[4 + row],
    camera[8 + row],
  ]);
  const shifts = [camera[12], camera[13], camera[15]];
  const pointWhere = (away: number) =>
    solve(rows, [
      right * away - shifts[0],
      up * away - shifts[1],
      away - shifts[2],
    ]);
  const eye = pointWhere(0);
  const ahead = pointWhere(1);
  return { eye, along: ahead.map((to, axis) => to - eye[axis]) as Point };
}

const determinant = ([a, b, c]: Point[]) =>
  a[0] * (b[1] * c[2] - b[2] * c[1]) -
  a[1] * (b[0] * c[2] - b[2] * c[0]) +
  a[2] * (b[0] * c[1] - b[1] * c[0]);

/** The point whose products with each row are the values given. */
function solve(rows: Point[], values: number[]) {
  const whole = determinant(rows);
  return [0, 1, 2].map(
    (axis) =>
      determinant(rows.map((row, i) => row.with(axis, values[i]) as Point)) /
      whole,
  ) as Point;
}

/** Where a line of sight enters and leaves the box the landscape fits in. */
function insideBox({ eye, along }: Sight, size: Point): [number, number] {
  let [from, to] = [0, Infinity];
  for (const axis of [0, 1, 2]) {
    const lowest = axis === 1 ? 0 : -size[axis];
    const ends = [lowest, size[axis]].map(
      (end) => (end - eye[axis]) / along[axis],
    );
    from = Math.max(from, Math.min(...ends));
    to = Math.min(to, Math.max(...ends));
  }
  return [from, to];
}
