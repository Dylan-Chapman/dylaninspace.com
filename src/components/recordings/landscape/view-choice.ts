/** Turns the landscape by its view buttons or by dragging it. */
import { turnedBy, VIEWS, type Angles } from "./camera";

const RADIANS_PER_PIXEL = 0.006;

/**
 * Calls `turnTo` with the angles the reader chooses. Returns how to look from
 * given angles, which marks the button for them if they have one.
 */
export function viewChoice(
  recording: HTMLElement,
  view: HTMLElement,
  turnTo: (angles: Angles) => void,
) {
  let chosen: Angles = VIEWS.front;
  const buttons = [
    ...recording.querySelectorAll<HTMLElement>("[data-view]"),
  ].map((button) => ({
    button,
    angles: VIEWS[button.dataset.view as keyof typeof VIEWS],
  }));

  function lookFrom(next: Angles) {
    chosen = next;
    for (const { button, angles } of buttons) {
      button.setAttribute("aria-pressed", String(angles === chosen));
    }
    turnTo(chosen);
  }

  for (const { button, angles } of buttons) {
    button.addEventListener("click", () => lookFrom(angles));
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
    lookFrom(
      turnedBy(chosen, {
        turn: -across * RADIANS_PER_PIXEL,
        tilt: down * RADIANS_PER_PIXEL,
      }),
    );
  });
  view.addEventListener("lostpointercapture", (event) => {
    if (event.pointerId === last?.id) last = undefined;
  });

  return lookFrom;
}
