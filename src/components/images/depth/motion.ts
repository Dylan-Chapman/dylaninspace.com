/** Moves the reader, easing toward where they want to be and drawing only while something moves. */
import { COAST_MS, speedKept } from "../shared/flick";
import { earthPause, type EarthPause } from "./earth-pause";
import { easedToward } from "./ease";
import type { Flight } from "./flight";
import { glideStep } from "./glide";
import type { Projection, Spot } from "./projection";
import type { Travel } from "./travel";

// How quickly the view catches up with scrolling and with a finger, in
// milliseconds, chosen by eye.
const EASE_MS = 400;
const FOLLOW_MS = 30;
// When the reader takes over from a flight, the view slows at this rate, for
// this many milliseconds, chosen by eye.
const SLOW_MS = 110;
const STOPPING_MS = 330;
// A glide takes this many milliseconds for the whole trip in from the ground,
// where the view turns and narrows at once. Past Earth it goes at a steady
// pace, in pinches per millisecond, but faster where that would take longer
// than this many milliseconds. All chosen by eye.
const WHOLE_TRIP_GLIDE_MS = 3000;
const GLIDE_PACE = 0.0045;
const LONGEST_GLIDE_MS = 2500;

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

interface Glide {
  /** How far along the way it goes, and how fast. */
  to: number;
  pace: number;
  /** How long it has been moving, in milliseconds. */
  moving: number;
  /** The photograph's pixel it brings to the middle of the view, if any. */
  toward?: { x: number; y: number };
}

/** How the reader is moving, for another view to go on from. Shares are of the way to the photograph. */
export interface Moment {
  shown: { share: number; x: number; y: number };
  wanted: { share: number; x: number; y: number };
  glide?: Glide;
  coast?: Coast;
  /** Where a flight was going, which the next view eases the rest of the way to. */
  flyingTo?: { share: number; x: number; y: number };
  /** Whether a chosen star or object is kept on the stage. */
  keeping: boolean;
  pause: EarthPause;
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
  let glide: Glide | undefined;
  let flight: (Flight & { gone: number }) | undefined;
  // How many milliseconds the view still slows for after a flight, and how
  // much stars beside the reader were dimmed when it stopped.
  let stopping: { left: number; dimmed: number } | undefined;
  // A point the view may go past the photograph's edges to keep on the stage.
  let kept: ArrayLike<number> | undefined;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let pause = earthPause(-wayStart);
  const tripPace = -pinchesAt(wayStart) / WHOLE_TRIP_GLIDE_MS;

  let frame = 0;
  let last = 0;
  function step(now: number) {
    frame = 0;
    const elapsed = last ? Math.min(now - last, 100) : 16;
    last = now;
    const flying = flight !== undefined;
    if (coast) coastFor(coast, elapsed);
    if (glide) glideFor(glide, elapsed);
    if (flight) flyFor(flight, elapsed);
    const settle = (key: keyof Spot, ms: number, near: number) => {
      shown[key] = reducedMotion.matches
        ? wanted[key]
        : easedToward(shown[key], wanted[key], elapsed, ms, near);
    };
    // A glide or a flight eases in and out by itself, so the view follows it
    // closely.
    const following = Boolean(motion.held || coast || glide || flying);
    const travelMs = stopping ? SLOW_MS : following ? FOLLOW_MS : EASE_MS;
    if (stopping && (stopping.left -= elapsed) <= 0) stopping = undefined;
    const before = { ...shown };
    settle("along", travelMs, 5e-4);
    pause.shown(shown.along, now);
    // A drag or glide can start beyond the photograph's edges. Ease back
    // from there at the usual pace even while following the pointer.
    const [insideX, insideY] = projection.within(
      before.along,
      before.x,
      before.y,
      kept,
    );
    settle("x", flying || before.x === insideX ? travelMs : EASE_MS, 0.02);
    settle("y", flying || before.y === insideY ? travelMs : EASE_MS, 0.02);
    if (!flying)
      [shown.x, shown.y] = projection.easedWithin(before, shown, kept);
    const changing = onFrame(reducedMotion.matches ? Infinity : elapsed);
    const still = (Object.keys(wanted) as (keyof Spot)[]).every(
      (key) => wanted[key] === shown[key],
    );
    // Coasting may already have asked for the next frame.
    if (still && !changing && !glide && !flight) last = 0;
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
    const slowing = speedKept(elapsed);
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

  function flyFor(current: NonNullable<typeof flight>, elapsed: number) {
    current.gone += elapsed;
    const time = current.gone / current.duration;
    if (time >= 1) flight = undefined;
    // The photograph's edges only limit where a flight ends. Held to them on
    // the way, the view would bend around them.
    Object.assign(wanted, current.at(time));
    onMove();
    redraw();
  }

  // Earth is a stop between the trip's pace and the one past it, where on the
  // way in the pause also holds the reader.
  function glideFor(current: Glide, elapsed: number) {
    const { to, toward = wanted } = current;
    const crossesEarth = wanted.along * to < 0;
    const stop = crossesEarth ? 0 : to;
    // The stretch to the next stop lies on one side of Earth.
    const side = wanted.along === 0 ? to : wanted.along;
    const pace = side < 0 ? tripPace : current.pace;
    const from = pinchesAt(wanted.along);
    current.moving += elapsed;
    const step = glideStep(
      pinchesAt(stop) - from,
      pace,
      current.moving,
      elapsed,
    );
    const before = wanted.along;
    const next =
      from + step === pinchesAt(stop) ? stop : alongAfterPinches(from + step);
    // The view follows a glide closely, so what it heads for is eased toward
    // the middle here. What's left at the end is eased as after a scroll.
    const sideways = (key: "x" | "y") =>
      next === to
        ? toward[key]
        : easedToward(wanted[key], toward[key], elapsed, EASE_MS, 1);
    moveTo(next, sideways("x"), sideways("y"));
    if (wanted.along === to) glide = undefined;
    else if (wanted.along === before || wanted.along === stop)
      current.moving = 0;
  }

  function redraw() {
    if (!frame) frame = requestAnimationFrame(step);
  }

  // Moves the reader as `position` does, but lets the view keep coasting.
  function moveTo(along: number, x: number, y: number, withoutPause = false) {
    if (withoutPause) pause.end();
    const allowed = withoutPause
      ? along
      : pause.limit(
          wanted.along,
          along,
          performance.now(),
          glide !== undefined,
        );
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
    get flying() {
      return flight !== undefined;
    },
    get coasting() {
      return coast !== undefined;
    },
    /** Where the reader is headed along the way, at the end of a glide or a flight. */
    get headingTo() {
      return flight?.to.along ?? glide?.to ?? wanted.along;
    },
    /** Where a flight is taking the reader, or else where they want to be. */
    get destination(): Spot {
      return flight?.to ?? wanted;
    },
    /** How much stars right beside the reader are dimmed now, from 0 to 1. */
    get dimsBeside() {
      if (flight) return flight.dimsBesideAt(flight.gone / flight.duration);
      return stopping ? (stopping.dimmed * stopping.left) / STOPPING_MS : 0;
    },
    /** How the reader is moving now. */
    get moment(): Moment {
      const at = ({ along, x, y }: Spot) => ({
        share: travel.shareAt(along),
        x,
        y,
      });
      return {
        shown: at(shown),
        wanted: at(wanted),
        glide: glide && { ...glide, to: travel.shareAt(glide.to) },
        coast,
        flyingTo: flight && at(flight.to),
        keeping: kept !== undefined,
        pause,
      };
    },
    /** Goes on from how the reader was moving in a view with the photograph set at another distance. */
    resume(moment: Moment) {
      const { alongAtShare } = travel;
      const spotOf = ({ share, x, y }: Moment["shown"]) => ({
        along: alongAtShare(share),
        x,
        y,
      });
      if (!moment.keeping) kept = undefined;
      const { along, x, y } = spotOf(moment.wanted);
      motion.position(along, x, y, true);
      Object.assign(shown, spotOf(moment.shown));
      glide = moment.glide && {
        ...moment.glide,
        to: alongAtShare(moment.glide.to),
      };
      ({ coast, pause } = moment);
      if (moment.flyingTo) {
        const to = spotOf(moment.flyingTo);
        motion.position(to.along, to.x, to.y, true);
      }
      onMove();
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
    keepInView() {
      if (!kept || flight) return;
      const [x, y] = projection.nearestMiddleKeeping(kept, wanted);
      if (x !== wanted.x || y !== wanted.y) motion.position(wanted.along, x, y);
    },
    /** Once the reader moves, even a panel resize must let the star leave the stage. */
    navigate(along: number, x: number, y: number) {
      kept = undefined;
      motion.position(along, x, y);
    },
    /**
     * Moves the reader to a point along the way, with the middle of the view
     * at a point of the photograph, as near it as the photograph's edges
     * allow. Moving the view any other way stops it coasting or gliding.
     * Travel through Earth pauses there, unless `withoutPause` says the
     * reader came from a link to a view on its other side.
     */
    position(along: number, x: number, y: number, withoutPause = false) {
      coast = undefined;
      glide = undefined;
      flight = undefined;
      moveTo(along, x, y, withoutPause);
    },
    /**
     * Travels to a point along the way, pausing at Earth. The
     * point of the photograph under `anchor`, a point on the stage, stays
     * where it is; without one, the middle of the view does, or goes
     * `toward` a point of the photograph as far as its edges allow.
     */
    travelTo(
      along: number,
      {
        anchor,
        toward = wanted,
      }: {
        anchor?: { x: number; y: number };
        toward?: { x: number; y: number };
      } = {},
    ) {
      const [dx, dy] = anchor ? projection.fromMiddle(anchor) : [0, 0];
      const before = projection.photoPixelsPerPixel(wanted.along);
      const after = projection.photoPixelsPerPixel(
        Math.min(1, Math.max(0, along)),
      );
      motion.navigate(
        along,
        toward.x + dx * (before - after),
        toward.y + dy * (before - after),
      );
    },
    /**
     * Travels to a point along the way at a steady pace, as if the reader
     * scrolled there, pausing at Earth on the way through. The middle of the
     * view goes `toward` a point of the photograph, if it's given.
     */
    glideTo(along: number, toward?: { x: number; y: number }) {
      if (reducedMotion.matches) return motion.travelTo(along, { toward });
      motion.stopFlying();
      coast = undefined;
      if (kept) motion.navigate(wanted.along, wanted.x, wanted.y);
      const to = Math.min(1, Math.max(wayStart, along));
      const pastEarth = (along: number) => pinchesAt(Math.max(0, along));
      const pinches = Math.abs(pastEarth(to) - pastEarth(wanted.along));
      glide = {
        to,
        pace: Math.max(GLIDE_PACE, pinches / LONGEST_GLIDE_MS),
        moving: glide?.moving ?? 0,
        toward,
      };
      onMove();
      redraw();
    },
    /** Flies to a spot, keeping a chosen star or object on the stage. Moving the view any other way stops it. */
    fly(next: Flight) {
      if (reducedMotion.matches || !next.duration) {
        const { along, x, y } = next.to;
        return motion.position(along, x, y, true);
      }
      coast = undefined;
      glide = undefined;
      pause.end();
      Object.assign(wanted, next.at(0));
      stopping = undefined;
      flight = { ...next, gone: 0 };
      onMove();
      redraw();
    },
    /**
     * Ends a flight a little farther along it, so the view slows to a stop.
     * Comes before working out where the reader goes instead.
     */
    stopFlying() {
      if (!flight) return;
      const dimmed = motion.dimsBeside;
      // The view already trails a flight by FOLLOW_MS, so going this much
      // farther starts slowing from the speed it has.
      const ahead = flight.gone + SLOW_MS - FOLLOW_MS;
      Object.assign(wanted, flight.at(Math.min(1, ahead / flight.duration)));
      flight = undefined;
      stopping = { left: STOPPING_MS, dimmed };
      redraw();
    },
    /** Keeps the view moving at a speed, slowing to a stop. */
    coast(speed: Coast) {
      if (reducedMotion.matches) return;
      glide = undefined;
      flight = undefined;
      coast = speed;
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
