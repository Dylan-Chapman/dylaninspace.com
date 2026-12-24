/** Turns the side view as the reader drags it, keeps it turning after a flick, and lets them pinch it. */
import { COAST_MS, flickSpeed, speedKept } from "../shared/flick";
import { pinchZoom } from "./pinch-zoom";
import { wheelTurned } from "./wheel";

// How many degrees the drawing turns for each pixel the pointer moves. On a
// narrow screen it turns farther for each pixel, so one drag across this
// share of the drawing always turns it all the way. Judged by eye.
const DEGREES_PER_PIXEL = 0.12;
const WHOLE_TURN_DRAG = 0.7;
// Turning an upright drawing by a degree leans its axis about a degree and a
// half on the screen, so this keeps the axis leaning as far as the finger
// goes around. Within this share of the drawing's width from its middle, a
// drag turns it less, so it doesn't spin.
const TURN_PER_WHEEL_DEGREE = 0.7;
const WHEEL_STEADY_WITHIN = 0.2;
// The drawing stops coasting with fewer degrees than this left to turn.
const TOO_LITTLE_TO_SEE = 0.05;

/** The drawing's turn, as the gestures read and change it. */
export interface Turning {
  readonly turn: number;
  readonly turns: { least: number; most: number };
  readonly upright: boolean;
  /** Turns the drawing as near to `turn` as it can go. */
  turnTo: (turn: number) => void;
}

/**
 * Follows the reader's drags and pinches on `holder`. A pinch enlarges
 * `frame`, which holds the drawing, and `onRest` is called once it's back at
 * its own size.
 */
export function sideGestures(
  holder: HTMLElement,
  frame: HTMLElement,
  turning: Turning,
  { onRest, signal }: { onRest: () => void; signal: AbortSignal },
) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // An upright drawing turns like a steering wheel around its middle, so
  // whichever part of it is held follows the finger. Across a wide screen,
  // the near end of the axis follows the pointer from side to side.
  function turnedBy(from: PointerEvent, to: PointerEvent) {
    const { left, top, width, height } = frame.getBoundingClientRect();
    if (!turning.upright) {
      const { least, most } = turning.turns;
      const degreesPerPixel = Math.max(
        DEGREES_PER_PIXEL,
        (most - least) / (WHOLE_TURN_DRAG * width),
      );
      return (from.clientX - to.clientX) * degreesPerPixel;
    }
    const spot = ({ clientX: x, clientY: y }: PointerEvent) => ({ x, y });
    const middle = { x: left + width / 2, y: top + height / 2 };
    return (
      TURN_PER_WHEEL_DEGREE *
      wheelTurned(spot(from), spot(to), middle, WHEEL_STEADY_WITHIN * width)
    );
  }

  let coasting = 0;
  const stopCoasting = () => cancelAnimationFrame(coasting);
  signal.addEventListener("abort", stopCoasting);
  function coast(speed: number) {
    if (reducedMotion.matches) return;
    let last = performance.now();
    const step = (now: number) => {
      const elapsed = Math.max(now - last, 0);
      last = now;
      const next = turning.turn + speed * elapsed;
      turning.turnTo(next);
      speed *= speedKept(elapsed);
      const left = Math.abs(speed) * COAST_MS;
      if (turning.turn === next && left > TOO_LITTLE_TO_SEE)
        coasting = requestAnimationFrame(step);
    };
    coasting = requestAnimationFrame(step);
  }

  let pressed: PointerEvent | undefined;
  const speed = flickSpeed<"turn">();
  const pinch = pinchZoom(holder, frame, {
    onStart() {
      pressed = undefined;
      stopCoasting();
    },
    onRest,
    signal,
  });
  holder.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0 || pressed || pinch.zoomed) return;
      stopCoasting();
      speed.restart();
      pressed = event;
      holder.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  holder.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerId !== pressed?.pointerId) return;
      turning.turnTo(turning.turn + turnedBy(pressed, event));
      pressed = event;
      speed.remember(event.timeStamp, { turn: turning.turn });
    },
    { signal },
  );
  const lift = (event: PointerEvent) => {
    if (event.pointerId !== pressed?.pointerId) return;
    pressed = undefined;
    const flicked = speed.at(event.timeStamp);
    if (flicked && event.type === "pointerup") coast(flicked.turn);
  };
  holder.addEventListener("pointerup", lift, { signal });
  holder.addEventListener("pointercancel", lift, { signal });

  return {
    /** Stops the drawing turning on its own. */
    stopCoasting,
    /** Whether a pinch shows the drawing at any size but its own. */
    get zoomed() {
      return pinch.zoomed;
    },
  };
}
