/** Shows each of the viewer's hints, and drops each action from it once the reader has done it, on this visit or an earlier one. */
import {
  TRIP_NAME_TAPPED,
  type HintProgress,
  isHintOver,
  readProgress,
  withDone,
  withVisit,
} from "./hint-progress";
import { DRAG_PX } from "../pointer-reach";

const STORED = "viewer-hints";

// Pinching and double-tapping count as scrolling: each zooms the photograph
// or travels in the 3D view. Scrolling also turns the side view.
type Gesture = "scroll" | "drag" | "name" | "star";
const DONE_BY: Record<Gesture, string[]> = {
  scroll: ["zoom", "travel", "turn"],
  drag: ["move", "turn"],
  name: ["name"],
  star: ["star"],
};

function loadProgress(): HintProgress {
  try {
    return readProgress(localStorage.getItem(STORED));
  } catch {
    return readProgress(null);
  }
}

export function viewerHints(dialog: HTMLElement, signal: AbortSignal) {
  const hints = [...dialog.querySelectorAll<HTMLElement>("[data-hint]")];
  const actionsOf = (hint: HTMLElement) => [
    ...hint.querySelectorAll<HTMLElement>("[data-action]"),
  ];
  const nameOf = (element: HTMLElement) =>
    element.dataset.hint ?? element.dataset.action!;
  let progress = loadProgress();
  // A hint on its last visit stays until the reader leaves, rather than
  // going as soon as they use its view.
  const visitsAtLoad = progress.visits;
  const visited = new Set<string>();

  // An action that needs the view zoomed in, such as moving, waits until it is.
  const waiting = (action: HTMLElement) =>
    action.hasAttribute("data-while-zoomed") &&
    !action.closest("[data-zoomed]");

  function show() {
    const shown = { ...progress, visits: visitsAtLoad };
    for (const hint of hints) {
      const actions = actionsOf(hint);
      for (const action of actions)
        action.hidden =
          progress.done.includes(nameOf(action)) || waiting(action);
      hint.hidden =
        isHintOver(shown, nameOf(hint), actions.map(nameOf)) ||
        actions.every((action) => action.hidden);
    }
  }
  show();
  const zoomed = new MutationObserver(show);
  for (const stage of dialog.querySelectorAll(
    "[data-stage], [data-depth-stage]",
  ))
    zoomed.observe(stage, { attributeFilter: ["data-zoomed"] });
  signal.addEventListener("abort", () => zoomed.disconnect());

  function did(gesture: Gesture, target: EventTarget | null) {
    const stage =
      target instanceof Element &&
      target.closest("[data-stage], [data-depth-stage], [data-side-stage]");
    if (!stage) return;
    let next = progress;
    for (const hint of hints) {
      if (!stage.contains(hint) || !hint.checkVisibility()) continue;
      if (!visited.has(nameOf(hint))) {
        visited.add(nameOf(hint));
        next = withVisit(next, nameOf(hint));
      }
      const done = actionsOf(hint)
        .filter((action) => action.checkVisibility())
        .map(nameOf)
        .filter((action) => DONE_BY[gesture].includes(action));
      if (done.length > 0) next = withDone(next, done);
    }
    if (next === progress) return;
    progress = next;
    show();
    try {
      localStorage.setItem(STORED, JSON.stringify(progress));
    } catch {
      // Without storage, the hints start afresh on the next visit.
    }
  }

  const listen = <K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (event: HTMLElementEventMap[K]) => void,
  ) => dialog.addEventListener(type, listener, { passive: true, signal });

  listen("wheel", (event) => did("scroll", event.target));
  listen("dblclick", (event) => {
    if ((event.target as Element).closest("[data-stage]"))
      did("scroll", event.target);
  });

  const pressed = new Map<number, { x: number; y: number }>();
  listen("pointerdown", (event) => {
    pressed.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pressed.size >= 2) did("scroll", event.target);
  });
  listen("pointermove", (event) => {
    const start = pressed.get(event.pointerId);
    if (!start || pressed.size !== 1) return;
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) >= DRAG_PX)
      did("drag", event.target);
  });
  const lift = (event: PointerEvent) => pressed.delete(event.pointerId);
  listen("pointerup", lift);
  listen("pointercancel", lift);

  listen(TRIP_NAME_TAPPED as keyof HTMLElementEventMap, (event) =>
    did("name", event.target),
  );
  // Choosing a star opens the panel about it.
  const about = dialog.querySelector("[data-chosen-panel]");
  const depthStage = dialog.querySelector("[data-depth-stage]");
  if (about && depthStage) {
    const opened = new MutationObserver(() => {
      if (about.hasAttribute("data-open")) did("star", depthStage);
    });
    opened.observe(about, { attributeFilter: ["data-open"] });
    signal.addEventListener("abort", () => opened.disconnect());
  }
}
