/** What the reader does on the stage with a mouse, a trackpad or fingers. */
import { pointOn } from "../shared/point-on";
import { DRAG_PX, reachOf } from "../shared/pointer-reach";
import { TRIP_NAME_TAPPED } from "../shared/viewer-gestures";
import type { Motion } from "./motion";
import type { Projection } from "./projection";
import type { Travel } from "./travel";

// How far one pixel of scrolling travels, in the steps of `wholeWay`. Chosen
// by eye so that stars pass one by one: one turn of a mouse wheel brings the
// photograph about 6% closer.
const ZOOM_PER_PIXEL = 0.00065;
// A pinch on a trackpad arrives as scrolling with the Control key held, in
// much smaller steps than a mouse wheel, so it travels this many times as far
// per pixel.
const TRACKPAD_PINCH = 5;
// For browsers that scroll by lines.
const PIXELS_PER_LINE = 16;
// A flick's speed is measured over the last SPEED_MS of the movement, and
// fingers held still for STILL_MS before lifting leave the view still.
const SPEED_MS = 100;
const STILL_MS = 60;

/** Which way the reader travels, and the point of the stage they travel toward, or its middle without one. */
export interface Heading {
  forward: boolean;
  at?: { x: number; y: number };
}

/** Where each pressed pointer is on the stage, by its id. */
export type Pressed = [number, { x: number; y: number }][];

export function stageGestures(
  stage: HTMLElement,
  {
    motion,
    travel,
    projection,
    finder,
    choose,
    prefetch,
    onTravel,
    tripPairAt,
    lookUp,
    nameAt,
    onPoint,
    onMouseMove,
    pressed = [],
    signal,
  }: {
    motion: Motion;
    travel: Travel;
    projection: Projection;
    /** Finds what a click chooses: a star, another object, or -1 for nothing. */
    finder: { at: (point: number[], reach: number) => number };
    /** The choice of the star or object whose name shows at a point on the stage, or -1. */
    nameAt: (point: { x: number; y: number }) => number;
    choose: (choice: number) => void;
    /** Starts fetching what's needed to describe a choice, before it's made. */
    prefetch: (choice: number) => void;
    /** Called when the reader scrolls, drags or pinches the view, with which way they travel, if they do, and the point of the stage they travel toward. */
    onTravel: (heading?: Heading) => void;
    /** The key of the name, star or lines of the trip's sky at a point on the stage. */
    tripPairAt: (point: { x: number; y: number }) => string | undefined;
    /** Looks up what's at an Alt-clicked spot in the dev server, and says whether it did. */
    lookUp?: (event: PointerEvent) => boolean;
    /** Called when the mouse moves over the stage or leaves it, or the view moves under it. */
    onPoint: () => void;
    /** Called when the reader moves the mouse over the stage. */
    onMouseMove: () => void;
    /** The fingers or mouse already pressed on the stage when the last view closed, which this one goes on following. */
    pressed?: Pressed;
    signal: AbortSignal;
  },
) {
  const { wanted } = motion;
  const { pinchesAt, alongAfterPinches, dragSpeed } = travel;
  const { fromMiddle, photoPixelsPerPixel } = projection;
  const stagePoint = (event: { clientX: number; clientY: number }) =>
    pointOn(stage, event);
  const pointers = new Map(pressed);

  // What a click would choose, or -1. Over a star or an object, the cursor
  // becomes a crosshair, which shows where a click lands without covering it.
  let hovered = -1;
  // On the trip in from the ground, the name, star or lines under the mouse
  // and the ones tapped or clicked last, as keys. As on the paper chart,
  // what's tapped stays highlighted until the pointer is on something else.
  let tripHovered: string | undefined;
  let tripTapped: string | undefined;
  let pointedAt: { x: number; y: number } | undefined;
  let looking = 0;
  // The trip in from the ground, before Earth, has no stars to choose.
  const pastTrip = () => wanted.along >= 0 && motion.shown.along >= 0;
  // A name chooses what it names, even over another star.
  const choiceAt = (point: { x: number; y: number }, reach: number) => {
    const named = nameAt(point);
    return named >= 0 ? named : finder.at(fromMiddle(point), reach);
  };
  function lookUnder() {
    looking = 0;
    onPoint();
    const still = pointedAt && pointers.size === 0 ? pointedAt : undefined;
    const choice = still && pastTrip() ? choiceAt(still, reachOf("mouse")) : -1;
    const pair = still && !pastTrip() ? tripPairAt(still) : undefined;
    if (choice === hovered && pair === tripHovered) return;
    if (choice >= 0 && choice !== hovered) prefetch(choice);
    hovered = choice;
    tripHovered = pair;
    stage.style.cursor = choice >= 0 ? "crosshair" : "";
    motion.redraw();
  }
  // Looks for what's under the mouse at most once a frame.
  const lookAgain = () => {
    if (!looking) looking = requestAnimationFrame(lookUnder);
  };
  const hover = (point?: { x: number; y: number }) => {
    pointedAt = point && { x: point.x, y: point.y };
    lookAgain();
  };

  stage.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      if (event.deltaY)
        onTravel({ forward: event.deltaY < 0, at: stagePoint(event) });
      const unit = [1, PIXELS_PER_LINE, stage.clientHeight][event.deltaMode];
      // As in the plain viewer, scrolling up goes closer.
      const sensitivity = event.ctrlKey ? TRACKPAD_PINCH : 1;
      const zoom = event.deltaY * unit * ZOOM_PER_PIXEL * sensitivity;
      motion.travelTo(wanted.along - zoom / travel.wholeWay, {
        anchor: stagePoint(event),
      });
    },
    { passive: false, signal },
  );

  let start = { x: 0, y: 0, spread: 0, along: 0, aimX: 0, aimY: 0 };
  const spreadOf = () => {
    const [a, b] = [...pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const middleOf = () => {
    const points = [...pointers.values()];
    const average = (key: "x" | "y") =>
      points.reduce((sum, point) => sum + point[key], 0) / points.length;
    return { x: average("x"), y: average("y") };
  };
  const begin = () => {
    start = {
      ...middleOf(),
      spread: spreadOf(),
      along: wanted.along,
      aimX: wanted.x,
      aimY: wanted.y,
    };
  };

  /** Follows the pointers that were already pressed, once the view is where they left it. */
  function goOn() {
    if (!pointers.size) return;
    motion.held = true;
    begin();
  }

  // Where the view was over the last SPEED_MS, to measure a flick's speed.
  const recent: { time: number; pinches: number; x: number; y: number }[] = [];

  // Only one pointer has been pressed, and it hasn't moved far.
  let tapping = false;
  stage.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0) return;
      stage.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, stagePoint(event));
      motion.held = true;
      // Touching a coasting view stops it, and doesn't count as a tap.
      tapping = pointers.size === 1 && !motion.coasting;
      motion.stopCoasting();
      if (pointers.size === 1) recent.length = 0;
      hover(undefined);
      begin();
    },
    { signal },
  );

  stage.addEventListener(
    "pointermove",
    (event) => {
      if (pointers.size === 0 && event.pointerType !== "touch") {
        // The browser also sends one for a still mouse when the page under
        // it changes.
        if (event.movementX || event.movementY) onMouseMove();
        hover(stagePoint(event));
      }
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, stagePoint(event));
      const now = middleOf();
      if (Math.hypot(now.x - start.x, now.y - start.y) >= DRAG_PX)
        tapping = false;
      if (tapping) return;
      if (pointers.size > 1 && start.spread > 0) {
        // The point of the photograph that was between the fingers stays
        // between them.
        const along = alongAfterPinches(
          pinchesAt(start.along) + Math.log2(spreadOf() / start.spread),
        );
        onTravel({ forward: along > start.along, at: now });
        const [fromX, fromY] = fromMiddle(start);
        const [toX, toY] = fromMiddle(now);
        const before = photoPixelsPerPixel(start.along);
        const after = photoPixelsPerPixel(along);
        const moved = after * dragSpeed(along);
        motion.navigate(
          along,
          start.aimX + fromX * (before - after) - (toX - fromX) * moved,
          start.aimY + fromY * (before - after) - (toY - fromY) * moved,
        );
        // Where the pause holds the view at Earth, or the way ends, the pinch
        // goes on from there, so the view doesn't jump ahead when it can move.
        if (wanted.along !== along) begin();
        remember(event.timeStamp);
        return;
      }
      onTravel();
      const scale = photoPixelsPerPixel(wanted.along);
      const speed = dragSpeed(wanted.along);
      const x = start.aimX - (now.x - start.x) * scale * speed;
      const y = start.aimY - (now.y - start.y) * scale * speed;
      motion.navigate(wanted.along, x, y);
      // Where the photograph stopped at its edge, dragging back moves it
      // again straight away.
      start.aimX += wanted.x - x;
      start.aimY += wanted.y - y;
      remember(event.timeStamp);
    },
    { signal },
  );

  const remember = (time: number) => {
    recent.push({
      time,
      pinches: pinchesAt(wanted.along),
      x: wanted.x,
      y: wanted.y,
    });
    while (time - recent[0].time > SPEED_MS) recent.shift();
  };
  const fling = (time: number) => {
    const [first, latest] = [recent[0], recent.at(-1)];
    recent.length = 0;
    if (!first || !latest) return;
    const took = latest.time - first.time;
    if (time - latest.time > STILL_MS || took <= 0) return;
    motion.coast({
      pinches: (latest.pinches - first.pinches) / took,
      x: (latest.x - first.x) / took,
      y: (latest.y - first.y) / took,
    });
  };

  const end = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return;
    motion.held = pointers.size > 0;
    if (pointers.size > 0) {
      tapping = false;
      return begin();
    }
    if (!tapping && event.type === "pointerup") fling(event.timeStamp);
    if (tapping && event.type === "pointerup" && pastTrip()) {
      if (lookUp?.(event)) return;
      const reach = reachOf(event.pointerType);
      choose(choiceAt(stagePoint(event), reach));
    } else if (tapping && event.type === "pointerup") {
      tripTapped = tripPairAt(stagePoint(event));
      if (tripTapped)
        stage.dispatchEvent(new Event(TRIP_NAME_TAPPED, { bubbles: true }));
    }
    if (event.pointerType !== "touch") hover(stagePoint(event));
    motion.redraw();
  };
  stage.addEventListener("pointerup", end, { signal });
  stage.addEventListener("pointerleave", () => hover(undefined), { signal });
  stage.addEventListener("pointercancel", end, { signal });

  return {
    get hovered() {
      return hovered;
    },
    /** The point of the stage under the mouse, if it's there and not pressed. */
    get pointedAt() {
      return pointedAt;
    },
    /** The key of the name highlighted on the trip, with what it names. */
    get highlighted() {
      return tripHovered ?? tripTapped;
    },
    /** Looks again for what's under the mouse, since the view moved under it. */
    afterFrame() {
      if (pointedAt) lookAgain();
    },
    goOn,
    /** Stops, and says which pointers are still pressed. */
    stop(): Pressed {
      cancelAnimationFrame(looking);
      return [...pointers];
    },
  };
}
