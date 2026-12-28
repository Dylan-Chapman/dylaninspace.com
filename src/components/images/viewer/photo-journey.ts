/** Works out how close to look at a star or a pair, and how long the photograph takes to get there. */
import type { Look } from "../shared/journey";
import type { Point, Size, ZoomLimits } from "./photo-placement";

/** Something to look at: the middle of a star, or of an object with a size, in pixels of the photograph. */
export interface Seen extends Point {
  width?: number;
  height?: number;
}

// Tuned by eye: close enough to make a star out, with some of the nebula
// around it still in view, and not so close that the photograph blurs.
const CLOSER_THAN_WHOLE = 6;
const MOST_PAST_ACTUAL = 2;
// How far apart a pair is on the stage, so its two rings stay clear of each other.
const PAIR_PX = 110;
// How much of the stage an object fills, or a pair that's far apart.
const SHARE_OF_STAGE = 0.5;

/** Looks at one thing in the photograph, or at several with all of them in view. */
export function lookAt(seen: Seen[], limits: ZoomLimits, stage: Size): Look {
  const xs = seen.map((one) => one.x);
  const ys = seen.map((one) => one.y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const apart = Math.hypot(right - left, bottom - top);
  const size = Math.max(
    ...seen.map(({ width = 0, height = 0 }) => Math.max(width, height)),
  );
  const alone = Math.min(
    limits.fit * CLOSER_THAN_WHOLE,
    limits.actual * MOST_PAST_ACTUAL,
  );
  const filling =
    (Math.min(stage.width, stage.height) * SHARE_OF_STAGE) / (size + apart);
  const besideAnother = apart > 0 ? PAIR_PX / apart : 0;
  const wanted =
    size > 0 ? filling : Math.min(filling, Math.max(alone, besideAnother));
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    scale: Math.min(limits.closest, Math.max(limits.fit, wanted)),
  };
}

const START_MS = 400;
// Slow enough that a long journey moves about one screen's width a second at
// its fastest. Much faster is uncomfortable to watch on a large monitor.
const MS_PER_LENGTH = 1200;
const LONGEST_MS = 4000;

/** How many milliseconds a journey of a length takes. */
export const journeyMs = (length: number) =>
  length < 0.01 ? 0 : Math.min(LONGEST_MS, START_MS + length * MS_PER_LENGTH);
