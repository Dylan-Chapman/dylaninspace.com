/**
 * What the reader does on the stage with a mouse, a trackpad or fingers:
 * scrolling and pinching travel, dragging moves sideways, a quick drag or
 * pinch keeps the view moving, and a click or tap chooses a star. With a
 * mouse, a star a click would choose is ringed before it's clicked.
 */
import { pointOn } from "../point-on";
import type { StarFinder } from "./find-star";
import type { Motion } from "./motion";
import type { Projection } from "./projection";
import type { Travel } from "./travel";

// A pointer that moves less than this many pixels between pressing and
// letting go is a click or a tap, not a drag.
export const TAP = 6;
// How far one pixel of scrolling travels, in the steps `wholeWay` is measured
// in: near the photograph, one turn of a mouse wheel brings it about 6%
// closer, and near Earth it moves the reader about 50 light-years for the
// Rosette. Slow enough that stars pass one by one, which shows how far apart
// they are.
const ZOOM_PER_PIXEL = 0.00065;
// A pinch on a trackpad arrives as scrolling with the Control key held, in
// much smaller steps than a mouse wheel, so it travels this many times as far
// per pixel.
const TRACKPAD_PINCH = 5;
// How many pixels of scrolling a line counts as, for browsers that scroll by
// lines.
const PIXELS_PER_LINE = 16;
// How far from the edge of a star's noticeable light, in pixels, a click or a
// finger can be and still choose it.
const CLICK_REACH = 4;
const TOUCH_REACH = 22;
// A flick's speed is measured over the last SPEED_MS of the movement, and
// fingers held still for STILL_MS before lifting leave the view still.
const SPEED_MS = 100;
const STILL_MS = 60;

export function stageGestures(
  stage: HTMLElement,
  canvas: HTMLCanvasElement,
  {
    motion,
    travel,
    projection,
    finder,
    choose,
    prefetch,
    onTravel,
    signal,
  }: {
    motion: Motion;
    travel: Travel;
    projection: Projection;
    finder: StarFinder;
    choose: (star: number) => void;
    /** Starts fetching a star's details, before it's chosen. */
    prefetch: (star: number) => void;
    /** Called when the reader scrolls, drags or pinches the view. */
    onTravel: () => void;
    signal: AbortSignal;
  },
) {
  const { wanted } = motion;
  const { lightYearsFromEarth, alongAt, pinchesTo, pinchedTo, dragSpeed } =
    travel;
  const { fromMiddle, photoPixelsPerPixel } = projection;
  const stagePoint = (event: { clientX: number; clientY: number }) =>
    pointOn(canvas, event);
  // The pointers pressed on the stage, by id, where they are now.
  const pointers = new Map<number, { x: number; y: number }>();

  // The star a click would choose, while a mouse is over the stage with no
  // button pressed, or -1. Over one, the cursor becomes a crosshair, which
  // shows exactly where a click lands without covering the star as the hand
  // does.
  let hovered = -1;
  let pointedAt: { x: number; y: number } | undefined;
  let looking = 0;
  function lookUnder() {
    looking = 0;
    const star =
      pointedAt && pointers.size === 0
        ? finder.at(fromMiddle(pointedAt), CLICK_REACH)
        : -1;
    if (star === hovered) return;
    hovered = star;
    if (star >= 0) prefetch(star);
    stage.style.cursor = star >= 0 ? "crosshair" : "";
    motion.redraw();
  }
  // Looks for the star under the mouse at most once a frame.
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
      onTravel();
      const unit = [1, PIXELS_PER_LINE, stage.clientHeight][event.deltaMode];
      // As in the plain viewer, scrolling up goes closer.
      const sensitivity = event.ctrlKey ? TRACKPAD_PINCH : 1;
      const zoom = event.deltaY * unit * ZOOM_PER_PIXEL * sensitivity;
      motion.travelTo(wanted.along - zoom / travel.wholeWay, stagePoint(event));
    },
    { passive: false, signal },
  );

  // One pointer moves the reader sideways; two pinch to travel, spreading
  // apart to go closer, and move the reader as they move together.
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

  // Where the view was during the last moments of a drag or pinch, for
  // measuring how fast it was moving.
  const recent: { time: number; pinches: number; x: number; y: number }[] = [];

  // Whether the pointers pressed on the stage could still be a click or a
  // tap: only one has been pressed, and it hasn't moved far.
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
      if (pointers.size === 0 && event.pointerType !== "touch")
        hover(stagePoint(event));
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, stagePoint(event));
      const now = middleOf();
      if (Math.hypot(now.x - start.x, now.y - start.y) >= TAP) tapping = false;
      if (!tapping) onTravel();
      if (pointers.size > 1 && start.spread > 0) {
        // The point of the photograph that was between the fingers stays
        // between them.
        const along = alongAt(
          pinchedTo(
            pinchesTo(lightYearsFromEarth(start.along)) +
              Math.log2(spreadOf() / start.spread),
          ),
        );
        const [fromX, fromY] = fromMiddle(start);
        const [toX, toY] = fromMiddle(now);
        const before = photoPixelsPerPixel(start.along);
        const after = photoPixelsPerPixel(along);
        const moved = after * dragSpeed(along);
        motion.go(
          along,
          start.aimX + fromX * (before - after) - (toX - fromX) * moved,
          start.aimY + fromY * (before - after) - (toY - fromY) * moved,
        );
        remember(event.timeStamp);
        return;
      }
      // Dragging right moves the reader left, so the view moves the way the
      // pointer does.
      const scale = photoPixelsPerPixel(wanted.along);
      const speed = dragSpeed(wanted.along);
      const x = start.aimX - (now.x - start.x) * scale * speed;
      const y = start.aimY - (now.y - start.y) * scale * speed;
      motion.go(wanted.along, x, y);
      // The photograph stops at its edges, and dragging back moves it again
      // straight away.
      start.aimX += wanted.x - x;
      start.aimY += wanted.y - y;
      remember(event.timeStamp);
    },
    { signal },
  );

  const remember = (time: number) => {
    recent.push({
      time,
      pinches: pinchesTo(lightYearsFromEarth(wanted.along)),
      x: wanted.x,
      y: wanted.y,
    });
    while (time - recent[0].time > SPEED_MS) recent.shift();
  };
  // The view keeps moving after the last finger lifts if it was moving just
  // before.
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
    if (tapping && event.type === "pointerup") {
      const reach = event.pointerType === "mouse" ? CLICK_REACH : TOUCH_REACH;
      choose(finder.at(fromMiddle(stagePoint(event)), reach));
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
    /** Looks again for the star under the mouse, since the view moved under it. */
    afterFrame() {
      if (pointedAt) lookAgain();
    },
    stop() {
      cancelAnimationFrame(looking);
    },
  };
}
