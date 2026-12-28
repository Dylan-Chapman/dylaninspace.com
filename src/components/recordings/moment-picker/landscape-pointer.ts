/** Tells what the pointer does on the landscape while moments are being marked: point, click, lock, drag a mark or scroll through time. */

const SECONDS_PER_PIXEL_SCROLLED = 0.01;
// In pixels. Farther than this, a click is a drag that turns the landscape.
const CLICK_REACH = 4;

interface Actions {
  /** Called with nothing when the pointer leaves the landscape or turns it. */
  point: (event?: PointerEvent) => void;
  click: (event: PointerEvent) => void;
  lock: (event: MouseEvent) => void;
  /** Called with the mark's place in the list. */
  grabMark: (mark: number) => void;
  dragMark: (event: PointerEvent) => void;
  dropMark: () => void;
  scroll: (seconds: number) => void;
}

/** `marks` is the drawing over the landscape that has the marks to drag. */
export function landscapePointer(
  view: HTMLElement,
  marks: SVGSVGElement,
  isOn: () => boolean,
  actions: Actions,
) {
  let pressedAt: PointerEvent | undefined;
  let dragging = false;

  /** Whether the pointer is on the landscape itself, not a handle or the card. */
  const isOnLandscape = ({ target }: Event) =>
    target === view || target instanceof HTMLCanvasElement;
  const isStillClick = ({ clientX, clientY }: PointerEvent) =>
    pressedAt !== undefined &&
    Math.hypot(clientX - pressedAt.clientX, clientY - pressedAt.clientY) <
      CLICK_REACH;

  marks.addEventListener("pointerdown", (event) => {
    const mark = (event.target as SVGElement).dataset.mark;
    if (mark === undefined || event.button !== 0) return;
    // The landscape under the mark would turn.
    event.stopPropagation();
    dragging = true;
    actions.grabMark(Number(mark));
    marks.setPointerCapture(event.pointerId);
  });
  marks.addEventListener("lostpointercapture", () => {
    dragging = false;
    actions.dropMark();
  });

  view.addEventListener("pointerdown", (event) => {
    pressedAt = event.button === 0 && isOnLandscape(event) ? event : undefined;
  });
  view.addEventListener("pointermove", (event) => {
    if (!isOn()) return;
    if (dragging) {
      actions.dragMark(event);
      return;
    }
    const isTurning = pressedAt && !isStillClick(event);
    actions.point(isOnLandscape(event) && !isTurning ? event : undefined);
  });
  view.addEventListener("pointerup", (event) => {
    const isClick = isOn() && isStillClick(event);
    pressedAt = undefined;
    if (isClick) actions.click(event);
  });
  view.addEventListener("pointerleave", () => actions.point());
  view.addEventListener("contextmenu", (event) => {
    if (!isOn() || !isOnLandscape(event)) return;
    event.preventDefault();
    actions.lock(event);
  });
  view.addEventListener(
    "wheel",
    (event) => {
      const isOnMark = marks.contains(event.target as Node);
      if (!isOn() || !(isOnLandscape(event) || isOnMark)) return;
      event.preventDefault();
      const pixels = event.deltaX || event.deltaY;
      actions.scroll(pixels * SECONDS_PER_PIXEL_SCROLLED);
    },
    { passive: false },
  );
}
