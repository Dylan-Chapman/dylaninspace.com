/** Moves the reader, easing toward where they want to be and drawing only while something moves. */
import { earthPause } from "./earth-pause";
import { easedToward } from "./ease";
import type { Projection, Spot } from "./projection";
import type { Travel } from "./travel";

// How quickly the view catches up with scrolling and with a finger, in
// milliseconds, chosen by eye.
const EASE_MS = 400;
const FOLLOW_MS = 30;
// About how long a flicked view takes to slow to a stop, as a flicked page does.
const COAST_MS = 300;

/**
 * How fast the view keeps moving on its own after a flick, in pinches,
 * counted as pinching counts them, and pixels of the photograph, per
 * millisecond.
 */
export interface Coast {
  pinches: number;
  x: number;
  y: number;
}

export type Motion = ReturnType<typeof createMotion>;

export function createMotion(
  start: Spot,
  {
    travel,
    projection,
    onMove,
    onFrame,
  }: {
    travel: Travel;
    projection: Projection;
    /** Called whenever where the reader wants to be changes. */
    onMove: () => void;
    /**
     * Draws the view where it's shown now, given how many milliseconds have
     * passed since the last frame, or Infinity when the reader prefers reduced
     * motion. Returns true while what it draws is still changing on its own.
     */
    onFrame: (elapsed: number) => boolean;
  },
) {
  const { pinchesAt, alongAfterPinches, start: wayStart } = travel;
  const wanted = { ...start };
  const shown = { ...start };
  let coast: Coast | undefined;
  // A point the view may go past the photograph's edges to keep on the stage.
  let kept: ArrayLike<number> | undefined;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const pause = earthPause(-wayStart);

  let frame = 0;
  let last = 0;
  function step(now: number) {
    frame = 0;
    const elapsed = last ? Math.min(now - last, 100) : 16;
    last = now;
    if (coast) coastFor(coast, elapsed);
    const settle = (key: keyof Spot, ms: number, near: number) => {
      shown[key] = reducedMotion.matches
        ? wanted[key]
        : easedToward(shown[key], wanted[key], elapsed, ms, near);
    };
    const following = motion.held || coast !== undefined;
    const travelMs = following ? FOLLOW_MS : EASE_MS;
    const before = { ...shown };
    settle("along", travelMs, 5e-4);
    pause.shown(shown.along, now);
    settle("x", travelMs, 0.02);
    settle("y", travelMs, 0.02);
    [shown.x, shown.y] = projection.easedWithin(before, shown, kept);
    const changing = onFrame(reducedMotion.matches ? Infinity : elapsed);
    const still = (Object.keys(wanted) as (keyof Spot)[]).every(
      (key) => wanted[key] === shown[key],
    );
    // Coasting may already have asked for the next frame.
    if (still && !changing) last = 0;
    else if (!frame) frame = requestAnimationFrame(step);
  }

  function coastFor(speed: Coast, elapsed: number) {
    const along = alongAfterPinches(
      pinchesAt(wanted.along) + speed.pinches * elapsed,
    );
    const x = wanted.x + speed.x * elapsed;
    const y = wanted.y + speed.y * elapsed;
    moveTo(along, x, y);
    if (wanted.along !== along) speed.pinches = 0;
    if (wanted.x !== x) speed.x = 0;
    if (wanted.y !== y) speed.y = 0;
    const slowing = Math.exp(-elapsed / COAST_MS);
    speed.pinches *= slowing;
    speed.x *= slowing;
    speed.y *= slowing;
    // Stop once the rest of the movement would be too little to see.
    const pinchesLeft = Math.abs(speed.pinches) * COAST_MS;
    const pixelsLeft =
      (Math.hypot(speed.x, speed.y) * COAST_MS) /
      projection.photoPixelsPerPixel(wanted.along);
    if (pinchesLeft < 0.005 && pixelsLeft < 1) coast = undefined;
  }

  function redraw() {
    if (!frame) frame = requestAnimationFrame(step);
  }

  // Moves the reader as `go` does, but lets the view keep coasting.
  function moveTo(along: number, x: number, y: number, withoutPause = false) {
    if (withoutPause) pause.end();
    const allowed = withoutPause
      ? along
      : pause.limit(wanted.along, along, performance.now());
    wanted.along = Math.min(1, Math.max(wayStart, allowed));
    [wanted.x, wanted.y] = projection.within(wanted.along, x, y, kept);
    onMove();
    redraw();
  }

  const motion = {
    /** Where the reader wants to be, and where the view shows them now. */
    wanted,
    shown,
    /** Whether a pointer is pressed on the stage, which the view follows closely. */
    held: false,
    get coasting() {
      return coast !== undefined;
    },
    redraw,
    moveTo,
    /**
     * Lets the view go past the photograph's edges to keep a point on the
     * stage, or with nothing, stops it. A view already past them glides back
     * inside, as far as the new point allows.
     */
    keepOnStage(point: ArrayLike<number> | undefined) {
      kept = point;
      moveTo(wanted.along, wanted.x, wanted.y);
    },
    /**
     * Moves the reader to a point along the way, with the middle of the view
     * at a point of the photograph, as near it as the photograph's edges
     * allow. Moving the view any other way than coasting stops it coasting.
     * Travel in from the ground pauses at Earth, unless `withoutPause` says
     * the reader chose where to go.
     */
    go(along: number, x: number, y: number, withoutPause = false) {
      coast = undefined;
      moveTo(along, x, y, withoutPause);
    },
    /**
     * Travels to a point along the way, pausing at Earth as `go` does. The
     * point of the photograph under `anchor`, a point on the stage, stays
     * where it is; without one, the middle of the view does.
     */
    travelTo(
      along: number,
      {
        anchor,
        withoutPause = false,
      }: { anchor?: { x: number; y: number }; withoutPause?: boolean } = {},
    ) {
      const [dx, dy] = anchor ? projection.fromMiddle(anchor) : [0, 0];
      const before = projection.photoPixelsPerPixel(wanted.along);
      const after = projection.photoPixelsPerPixel(
        Math.min(1, Math.max(0, along)),
      );
      motion.go(
        along,
        wanted.x + dx * (before - after),
        wanted.y + dy * (before - after),
        withoutPause,
      );
    },
    /** Keeps the view moving at a speed, slowing to a stop. */
    coast(speed: Coast) {
      if (!reducedMotion.matches) coast = speed;
    },
    stopCoasting() {
      coast = undefined;
    },
    /** Shows the view where the reader wants to be, without easing there. */
    jump() {
      Object.assign(shown, wanted);
    },
    stop() {
      cancelAnimationFrame(frame);
    },
  };
  return motion;
}
