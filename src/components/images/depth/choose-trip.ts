/** Lets the reader choose a trip to one object by how they move through the 3D view, and notices one shown at another's distance. */
import type { View } from "../shared/view";
import type { Heading } from "./gestures";
import type { Motion } from "./motion";
import { shownAtAnother, type Destination } from "./object-trip";
import type { Projection, Spot } from "./projection";
import { NEAR_EARTH, type Travel } from "./travel";
import { tripChoice, type Aim } from "./trip-choice";

/** The distances the photograph can be set at, for a photograph whose objects lie at very different ones. */
export interface Distances {
  destinations: Destination[];
  current: Destination;
  /** Whether what the reader travels toward still chooses where they're headed, which a link or a button stops until they've been back to Earth. */
  choosing: boolean;
  /**
   * Called as the reader sets off toward another destination, or comes back
   * to Earth, with where they're headed now and what they've chosen.
   */
  onSetOff: (to: Destination, kept: View) => void;
  /** Called at Earth with where the reader would go from there, as they point at things. */
  onPoint: (to: Destination) => void;
  /** Called when the reader stops at an object shown at another's distance, and with nothing once they move on. */
  onNotice: (object: Destination | undefined) => void;
}

export function chooseTrip(
  { destinations, current, choosing, onSetOff, onPoint, onNotice }: Distances,
  {
    motion,
    projection,
    travel,
    stage,
    heading,
    headingFor,
    mouseAt,
    viewed,
    signal,
  }: {
    motion: Motion;
    projection: Projection;
    travel: Travel;
    stage: { clientWidth: number; clientHeight: number };
    /** Which way the reader last traveled, or nothing once they've moved the view another way. */
    heading: () => Heading | undefined;
    /** The photograph's pixel that traveling forward without a pointer heads for, if not the middle of the view. */
    headingFor: () => { x: number; y: number } | undefined;
    /** The point of the stage under the mouse, if it's there. */
    mouseAt: () => Heading["at"];
    /** What the reader is looking at. */
    viewed: () => View;
    signal: AbortSignal;
  },
) {
  const isAway = () =>
    travel.lightYearsFromEarth(motion.shown.along) >= NEAR_EARTH;

  // How many times larger the photograph is than from Earth.
  const grownAt = (along: number) =>
    projection.photoPixelsPerPixel(0) / projection.photoPixelsPerPixel(along);

  // The photograph's pixel at a point of the stage, or without one, where
  // traveling forward heads.
  function pixelAt(at: Heading["at"], spot: Spot) {
    const target = headingFor();
    if (!at && target) return [target.x, target.y];
    return projection.onPhotograph(
      spot,
      at ? projection.fromMiddle(at) : [0, 0],
    );
  }

  const aimAt = (at: Heading["at"]): Aim => ({
    toward: pixelAt(at, motion.shown),
    scale: projection.photoPixelsPerPixel(motion.shown.along),
    grown: grownAt(motion.wanted.along),
  });

  let away = isAway();
  const choice = tripChoice({
    destinations,
    current,
    choosing,
    away,
    returning: motion.wanted.along <= 0,
  });

  function setOff(to: Destination) {
    if (to === current) return;
    const { group, star, object } = viewed();
    // Waits for this frame to end, since this view closes.
    queueMicrotask(() => {
      if (!signal.aborted) onSetOff(to, { group, star, object });
    });
  }

  /** Says where the reader would go from Earth, by what's under the mouse or chosen. */
  function point() {
    const pastTrip = motion.shown.along >= 0;
    onPoint(pastTrip ? choice.pointingAt(aimAt(mouseAt())) : current);
  }

  // The object the reader is looking at, if the photograph is set at another's
  // distance.
  function atAnother() {
    const { along, x, y } = motion.wanted;
    if (along <= 0) return undefined;
    const scale = projection.photoPixelsPerPixel(along);
    const last = heading();
    return shownAtAnother(destinations, current, {
      middle: [x, y],
      toward: last?.forward ? pixelAt(last.at, motion.wanted) : undefined,
      grown: grownAt(along),
      shorterSide: Math.min(stage.clientWidth, stage.clientHeight) * scale,
    });
  }

  // The object the reader was last told is shown at another's distance.
  let noticed: Destination | undefined;
  function notice(object: Destination | undefined) {
    if (object === noticed) return;
    noticed = object;
    onNotice(object);
  }

  return {
    point,
    /** Follows the reader once a frame is drawn, by which way they last traveled. */
    afterFrame() {
      const last = heading();
      const wasAway = away;
      away = isAway();
      setOff(choice.next(away, last?.forward ? aimAt(last.at) : undefined));
      if (away !== wasAway) point();
    },
    /** Takes back the notice once the reader has moved on from the object. */
    onMove() {
      if (noticed && !atAnother()) notice(undefined);
    },
    /** Notices the object the reader has stopped at. */
    onRest: () => notice(atAnother()),
  };
}
