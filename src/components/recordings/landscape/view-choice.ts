/** Turns the landscape by its view buttons, by dragging it or with the arrow keys. */
import { turnedBy, VIEWS, type Angles } from "./camera";

const RADIANS_PER_PIXEL = 0.006;
const RADIANS_PER_KEY = 0.1;

const KEYS: Record<string, Angles> = {
  ArrowLeft: { turn: RADIANS_PER_KEY, tilt: 0 },
  ArrowRight: { turn: -RADIANS_PER_KEY, tilt: 0 },
  ArrowUp: { turn: 0, tilt: -RADIANS_PER_KEY },
  ArrowDown: { turn: 0, tilt: RADIANS_PER_KEY },
};

/**
 * Calls `turnTo` with the angles the reader chooses, starting from the ones
 * they see now. Returns how to mark the button for the view they see, if it
 * has one.
 */
export function viewChoice(
  viewer: HTMLElement,
  view: HTMLElement,
  anglesNow: () => Angles,
  turnTo: (angles: Angles) => void,
) {
  const buttons = [...viewer.querySelectorAll<HTMLElement>("[data-view]")].map(
    (button) => ({
      button,
      angles: VIEWS[button.dataset.view as keyof typeof VIEWS],
    }),
  );
  for (const { button, angles } of buttons) {
    button.addEventListener("click", () => turnTo(angles));
  }

  // Where the finger or mouse was last. Phones report how far it moved since
  // then, as movementX, in different units or not at all.
  let last: { id: number; x: number; y: number } | undefined;
  view.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || last) return;
    view.setPointerCapture(event.pointerId);
    last = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  view.addEventListener("pointermove", (event) => {
    if (event.pointerId !== last?.id) return;
    const { pointerId: id, clientX: x, clientY: y } = event;
    const [across, down] = [x - last.x, y - last.y];
    if (!across && !down) return;
    last = { id, x, y };
    turnTo(
      turnedBy(anglesNow(), {
        turn: -across * RADIANS_PER_PIXEL,
        tilt: down * RADIANS_PER_PIXEL,
      }),
    );
  });
  view.addEventListener("lostpointercapture", (event) => {
    if (event.pointerId === last?.id) last = undefined;
  });

  viewer.addEventListener("keydown", (event) => {
    const turn = KEYS[event.key];
    // The arrow keys move a slider, and scroll the card.
    const isTaken = (event.target as Element).closest("input, [popover]");
    if (!turn || isTaken || event.altKey || event.ctrlKey || event.metaKey)
      return;
    event.preventDefault();
    turnTo(turnedBy(anglesNow(), turn));
  });

  return function markView() {
    for (const { button, angles } of buttons) {
      button.setAttribute("aria-pressed", String(angles === anglesNow()));
    }
  };
}
