/** Scrolling, dragging, pinching and double-tapping the photograph, and clicking on it or beside it. */
import { pointOn } from "../point-on";
import type { Placement, Point } from "./photo-placement";
import type { PhotoZoom } from "./photo-zoom";

// Taps closer together than this in time and distance count as a double tap.
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_PX = 30;
// A press that moves further than this is a drag, not a click.
const CLICK_SLOP_PX = 6;
// How much a pixel of scrolling zooms. A pinch on a trackpad arrives as
// scrolling with the Control key held, in much smaller steps.
const WHEEL_ZOOM = 0.002;
const TRACKPAD_PINCH_ZOOM = 0.01;
// How many pixels of scrolling a line counts as, for browsers that scroll by lines.
const PIXELS_PER_LINE = 16;

const centerOf = (points: Point[]) => ({
  x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
  y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
});
const spreadOf = (points: Point[]) =>
  points.length > 1
    ? Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
    : 0;

export function photoGestures(
  stage: HTMLElement,
  photo: HTMLImageElement,
  zoom: PhotoZoom,
  {
    onTap,
    onTapBeside,
  }: {
    /** Called for a tap or a click, and says whether it did something with it. */
    onTap: (event: PointerEvent) => boolean;
    onTapBeside: () => void;
  },
) {
  const pointAt = (event: { clientX: number; clientY: number }) =>
    pointOn(stage, event);

  stage.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const pixelsPer = [1, PIXELS_PER_LINE, stage.clientHeight][
        event.deltaMode
      ];
      const zoomPerPixel = event.ctrlKey ? TRACKPAD_PINCH_ZOOM : WHEEL_ZOOM;
      zoom.zoomTo(
        zoom.placement.scale *
          Math.exp(-event.deltaY * pixelsPer * zoomPerPixel),
        pointAt(event),
      );
    },
    { passive: false },
  );

  const pointers = new Map<number, Point>();
  let start: (Placement & { center: Point; spread: number }) | null = null;
  let travel = 0;
  let lastTap: { time: number; at: Point; waiting: number } | null = null;

  function beginGesture() {
    const points = [...pointers.values()];
    start = {
      ...zoom.placement,
      center: centerOf(points),
      spread: spreadOf(points),
    };
  }

  stage.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    stage.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, pointAt(event));
    if (pointers.size === 1) travel = 0;
    beginGesture();
  });

  stage.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId) || !start) return;
    const before = pointers.get(event.pointerId)!;
    const now = pointAt(event);
    travel += Math.hypot(now.x - before.x, now.y - before.y);
    pointers.set(event.pointerId, now);

    const points = [...pointers.values()];
    const center = centerOf(points);
    if (points.length > 1 && start.spread > 0) {
      const scale = zoom.clamp((start.scale * spreadOf(points)) / start.spread);
      // Keep the point of the photograph that was between the fingers there.
      const between = {
        x: (start.center.x - start.x) / start.scale,
        y: (start.center.y - start.y) / start.scale,
      };
      zoom.place({
        scale,
        x: center.x - between.x * scale,
        y: center.y - between.y * scale,
      });
    } else {
      zoom.place({
        scale: zoom.placement.scale,
        x: start.x + (center.x - start.center.x),
        y: start.y + (center.y - start.center.y),
      });
    }
  });

  function endPointer(event: PointerEvent) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    if (pointers.size > 0) {
      // One finger lifted from a pinch: carry on dragging with the other.
      beginGesture();
      return;
    }
    start = null;
    if (event.type === "pointercancel" || travel > CLICK_SLOP_PX) return;

    if (event.pointerType === "mouse") return tap(event);
    // A finger's tap waits to see if it's the first of a double tap, so a
    // double tap that zooms doesn't also choose the object under it.
    const at = pointAt(event);
    const now = performance.now();
    const isDouble =
      lastTap &&
      now - lastTap.time < DOUBLE_TAP_MS &&
      Math.hypot(at.x - lastTap.at.x, at.y - lastTap.at.y) < DOUBLE_TAP_PX;
    if (lastTap) clearTimeout(lastTap.waiting);
    if (isDouble) {
      lastTap = null;
      return zoom.switchZoom(at);
    }
    lastTap = {
      time: now,
      at,
      waiting: window.setTimeout(() => {
        lastTap = null;
        tap(event);
      }, DOUBLE_TAP_MS),
    };
  }

  function tap(event: PointerEvent) {
    if (onTap(event)) return;
    const box = photo.getBoundingClientRect();
    const onPhoto =
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;
    if (!onPhoto) onTapBeside();
  }
  stage.addEventListener("pointerup", endPointer);
  stage.addEventListener("pointercancel", endPointer);

  stage.addEventListener("dblclick", (event) =>
    zoom.switchZoom(pointAt(event)),
  );
}
