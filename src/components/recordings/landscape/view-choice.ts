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
  view.addEventListener("pointerdown", (event) => {
    if (event.button === 0) view.setPointerCapture(event.pointerId);
  });
  view.addEventListener("pointermove", (event) => {
    if (!view.hasPointerCapture(event.pointerId)) return;
    if (!event.movementX && !event.movementY) return;
    lookFrom(
      turnedBy(chosen, {
        turn: -event.movementX * RADIANS_PER_PIXEL,
        tilt: event.movementY * RADIANS_PER_PIXEL,
      }),
    );
  });

  return lookFrom;
}
