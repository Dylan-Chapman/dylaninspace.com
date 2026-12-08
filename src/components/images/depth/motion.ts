/**
 * Moves the reader. The view eases toward where the reader wants to be, one
 * frame at a time, and keeps moving after a flick. It draws only while
 * something is moving, so a still view costs nothing.
 */
import type { Projection, Spot } from "./projection";
import type { Travel } from "./travel";

// How quickly the view catches up with the reader's scrolling and follows a
// finger, in milliseconds. Travel glides for a while after each turn of the
// wheel, rather than jumping.
const EASE_MS = 400;
const FOLLOW_MS = 30;
// After a flick, the view slows to a stop over about this long, as a page
// does when it's flicked.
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
    /** Draws the view where it's shown now. */
    onFrame: () => void;
  },
) {
  const { lightYearsFromEarth, alongAt, pinchesTo, pinchedTo, closest } =
    travel;
  const wanted = { ...start };
  const shown = { ...start };
  let coast: Coast | undefined;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let frame = 0;
  let last = 0;
  function step(now: number) {
    frame = 0;
    const elapsed = last ? Math.min(now - last, 100) : 16;
    last = now;
    if (coast) coastFor(coast, elapsed);
    // Each value stops easing once it's closer than `near` to where it's
    // going, which is too little to see.
    const settle = (key: keyof Spot, ms: number, near: number) => {
      const gap = wanted[key] - shown[key];
      shown[key] =
        reducedMotion.matches || Math.abs(gap) < near
          ? wanted[key]
          : shown[key] + gap * (1 - Math.exp(-elapsed / ms));
    };
    // While the view coasts, it follows its movement as closely as it follows
    // a finger.
    const following = motion.held || coast !== undefined;
    const travelMs = following ? FOLLOW_MS : EASE_MS;
    settle("along", travelMs, 5e-4);
    settle("x", travelMs, 0.02);
    settle("y", travelMs, 0.02);
    onFrame();
    const still = (Object.keys(wanted) as (keyof Spot)[]).every(
      (key) => wanted[key] === shown[key],
    );
    // Coasting may already have asked for the next frame.
    if (still) last = 0;
    else if (!frame) frame = requestAnimationFrame(step);
  }

  function coastFor(speed: Coast, elapsed: number) {
    const lightYears = pinchedTo(
      pinchesTo(lightYearsFromEarth(wanted.along)) + speed.pinches * elapsed,
    );
    const x = wanted.x + speed.x * elapsed;
    const y = wanted.y + speed.y * elapsed;
    moveTo(alongAt(lightYears), x, y);
    // It stops moving in a direction the view can't go any further.
    if (lightYears <= 0 || lightYears >= closest) speed.pinches = 0;
    if (wanted.x !== x) speed.x = 0;
    if (wanted.y !== y) speed.y = 0;
    const slowing = Math.exp(-elapsed / COAST_MS);
    speed.pinches *= slowing;
    speed.x *= slowing;
    speed.y *= slowing;
    // Once the rest of the movement would be too little to see, it stops.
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
  function moveTo(along: number, x: number, y: number) {
    wanted.along = Math.min(1, Math.max(0, along));
    [wanted.x, wanted.y] = projection.within(wanted.along, x, y);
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
     * Moves the reader to a point along the way, with the middle of the view
     * at a point of the photograph, as near it as the photograph's edges
     * allow. Moving the view any other way than coasting stops it coasting.
     */
    go(along: number, x: number, y: number) {
      coast = undefined;
      moveTo(along, x, y);
    },
    /**
     * Travels to a point along the way. The point of the photograph under
     * `anchor`, a point on the stage, stays where it is; without one, the
     * middle of the view does.
     */
    travelTo(along: number, anchor?: { x: number; y: number }) {
      const [dx, dy] = anchor ? projection.fromMiddle(anchor) : [0, 0];
      const before = projection.photoPixelsPerPixel(wanted.along);
      const after = projection.photoPixelsPerPixel(
        Math.min(1, Math.max(0, along)),
      );
      motion.go(
        along,
        wanted.x + dx * (before - after),
        wanted.y + dy * (before - after),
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
