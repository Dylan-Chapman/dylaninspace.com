/** Turns the landscape by its view buttons, by dragging it or with Shift and the arrow keys. */
import { isForViewer } from "../arrow-keys";
import { turnedBy, VIEWS, type Angles } from "./camera";
import type { roomToTurn } from "./room-to-turn";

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
  /** Told when the reader starts and stops turning. */
  room: Omit<ReturnType<typeof roomToTurn>, "pullBack">,
) {
  const buttons = [...viewer.querySelectorAll<HTMLElement>("[data-view]")].map(
    (button) => ({
      button,
      angles: VIEWS[button.dataset.view as keyof typeof VIEWS],
    }),
  );
  for (const { button, angles } of buttons) {
    button.addEventListener("click", () => {
      room.settle();
      turnTo(angles);
    });
  }

  // Where the finger or mouse was last. Phones report how far it moved since
  // then, as movementX, in different units or not at all.
  let last: { id: number; x: number; y: number } | undefined;
  view.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || last) return;
    view.setPointerCapture(event.pointerId);
    last = { id: event.pointerId, x: event.clientX, y: event.clientY };
    room.hold();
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
    if (event.pointerId !== last?.id) return;
    last = undefined;
    room.letGo();
  });

  viewer.addEventListener("keydown", (event) => {
    const turn = KEYS[event.key];
    if (!turn || !event.shiftKey || !isForViewer(event)) return;
    event.preventDefault();
    room.hold();
    turnTo(turnedBy(anglesNow(), turn));
    const isDragging = last !== undefined;
    if (!isDragging) room.letGo();
  });

  return function markView() {
    for (const { button, angles } of buttons) {
      button.setAttribute("aria-pressed", String(angles === anglesNow()));
    }
  };
}
