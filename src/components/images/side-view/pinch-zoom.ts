/** Zooms the side view while two fingers pinch it, and springs it back when one lifts. */
import { pointOn } from "../shared/point-on";

interface Spot {
  x: number;
  y: number;
}
type Fingers = [Spot, Spot];

const MOST_ZOOM = 4;
// How long the drawing takes to spring back, judged by eye.
const SPRING_MS = 280;

const middleOf = ([a, b]: Fingers) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});
const spreadOf = ([a, b]: Fingers) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * How much larger a pinch draws something, and how far it moves its top left
 * corner, so what was between the fingers when they came down stays between
 * them. It never draws it smaller than it was.
 */
export function pinched(start: Fingers, now: Fingers) {
  const spread = spreadOf(now) / Math.max(spreadOf(start), 1);
  const scale = Math.min(Math.max(spread, 1), MOST_ZOOM);
  const from = middleOf(start);
  const to = middleOf(now);
  return { scale, x: to.x - from.x * scale, y: to.y - from.y * scale };
}

/**
 * Lets the reader pinch `drawing` where it's shown in `holder`, which doesn't
 * move, calling `onStart` as a pinch starts and `onRest` once the drawing is
 * back at its own size.
 */
export function pinchZoom(
  holder: HTMLElement,
  drawing: HTMLElement,
  {
    onStart,
    onRest,
    signal,
  }: { onStart: () => void; onRest: () => void; signal: AbortSignal },
) {
  const scroller = holder.parentElement!;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fingers = new Map<number, Spot>();
  let start: Fingers | undefined;
  let spring: Animation | undefined;

  function rest() {
    spring = undefined;
    scroller.style.overflow = "";
    onRest();
  }

  function letGo() {
    start = undefined;
    const from = drawing.style.transform;
    drawing.style.transform = "";
    if (reducedMotion.matches || !from) return rest();
    spring = drawing.animate(
      [{ transform: from }, { transform: "translate(0px, 0px) scale(1)" }],
      { duration: SPRING_MS, easing: "cubic-bezier(0.2, 0.9, 0.3, 1)" },
    );
    spring.onfinish = rest;
  }

  holder.addEventListener(
    "pointerdown",
    (event) => {
      if (event.pointerType !== "touch") return;
      if (spring) {
        spring.onfinish = null;
        spring.cancel();
        rest();
      }
      fingers.set(event.pointerId, pointOn(holder, event));
      if (fingers.size !== 2) return;
      start = [...fingers.values()] as Fingers;
      holder.setPointerCapture(event.pointerId);
      drawing.style.transformOrigin = "0 0";
      // The enlarged drawing would otherwise add scrollbars.
      scroller.style.overflow = "hidden";
      onStart();
    },
    { signal },
  );
  holder.addEventListener(
    "pointermove",
    (event) => {
      if (!fingers.has(event.pointerId)) return;
      fingers.set(event.pointerId, pointOn(holder, event));
      if (!start) return;
      const { scale, x, y } = pinched(start, [...fingers.values()] as Fingers);
      drawing.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    },
    { signal },
  );
  const lift = (event: PointerEvent) => {
    if (fingers.delete(event.pointerId) && start) letGo();
  };
  holder.addEventListener("pointerup", lift, { signal });
  holder.addEventListener("pointercancel", lift, { signal });

  return {
    /** Whether the drawing is shown at any size but its own. */
    get zoomed() {
      return start !== undefined || spring !== undefined;
    },
  };
}
