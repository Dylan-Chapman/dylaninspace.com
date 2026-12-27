/** Works out how close to look at a star or a pair, and how the photograph moves to get there. */
import type { Point, Size, ZoomLimits } from "./photo-placement";

/** What the viewer looks at: the point of the photograph in the middle of the stage, at `scale` CSS pixels per file pixel. */
export interface Look extends Point {
  scale: number;
}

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

// How strongly a long journey pulls back before closing in. Tuned by eye,
// lower than the 1.4 van Wijk and Nuij suggest, for a calmer move.
const PULL_BACK = 1.2;
const START_MS = 400;
// Slow enough that a long journey moves about one screen's width a second at
// its fastest. Much faster is uncomfortable to watch on a large monitor.
const MS_PER_LENGTH = 1200;
const LONGEST_MS = 4000;
// How much of a journey is spent speeding up, and as much slowing down.
const RAMP = 0.25;

/** How far along a journey is after a share of its time: it sets off and arrives gently, and holds a steady pace between. */
export function eased(time: number): number {
  if (time > 0.5) return 1 - eased(1 - time);
  const pace = 1 / (1 - RAMP);
  if (time > RAMP) return pace * (time - RAMP / 2);
  const turn = Math.PI / RAMP;
  return (pace * (time - Math.sin(turn * time) / turn)) / 2;
}

/**
 * The way from one look to another. When one is a closer look at part of the
 * other, it dives straight there. Otherwise it pulls back and closes in
 * again, so the reader sees where they're going. `at` takes how far through
 * it is, from 0 to 1.
 */
export function journeyBetween(from: Look, to: Look, stageWidth: number) {
  const [w0, w1] = [stageWidth / from.scale, stageWidth / to.scale];
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const distance = Math.hypot(dx, dy);
  const { length, along } =
    distance <= Math.abs(w0 - w1) * 0.75
      ? dive(w0, w1)
      : pullBack(w0, w1, distance);

  return {
    duration:
      length < 0.01
        ? 0
        : Math.min(LONGEST_MS, START_MS + length * MS_PER_LENGTH),
    at(through: number): Look {
      const { moved, width } = along(length * through);
      return {
        x: from.x + dx * moved,
        y: from.y + dy * moved,
        scale: stageWidth / width,
      };
    },
  };
}

// Zooms around one point that stays still on the stage, so the move and the
// zoom read as a single motion.
function dive(w0: number, w1: number) {
  const length = Math.abs(Math.log(w1 / w0)) / PULL_BACK;
  const way = Math.sign(w1 - w0);
  return {
    length,
    along(s: number) {
      const width = w0 * Math.exp(way * PULL_BACK * s);
      return { moved: way ? (width - w0) / (w1 - w0) : 1, width };
    },
  };
}

// The smoothest way between two distant looks, after van Wijk and Nuij (2003).
function pullBack(w0: number, w1: number, distance: number) {
  const squared = PULL_BACK ** 2;
  const reach = squared ** 2 * distance ** 2;
  const slope = (width: number, sign: 1 | -1) =>
    Math.asinh(
      -(w1 ** 2 - w0 ** 2 + sign * reach) / (2 * width * squared * distance),
    );
  const [r0, r1] = [slope(w0, 1), slope(w1, -1)];
  return {
    length: (r1 - r0) / PULL_BACK,
    along(s: number) {
      const r = PULL_BACK * s + r0;
      return {
        moved:
          (w0 / (squared * distance)) *
          (Math.cosh(r0) * Math.tanh(r) - Math.sinh(r0)),
        width: (w0 * Math.cosh(r0)) / Math.cosh(r),
      };
    },
  };
}
