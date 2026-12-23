/** Shows what the reader can do with the landscape in the hint under it, until they've done it on this visit or an earlier one. */
import { hintMemory } from "@/components/common/viewer/hint-memory";

const HINT = "landscape";

/** What the hint offers, by the names of its parts. */
export type LandscapeAction = "turn-landscape" | "choose-frequencies";

/** Returns what to call when the reader does something the hint offers. */
export function landscapeHint(viewer: HTMLElement) {
  const view = viewer.querySelector<HTMLElement>("[data-landscape]")!;
  const hint = viewer.querySelector<HTMLElement>("[data-landscape-hint]")!;
  const actions = [...hint.querySelectorAll<HTMLElement>("[data-action]")];
  const nameOf = (action: HTMLElement) => action.dataset.action!;
  const memory = hintMemory();
  let held = 0;

  function show() {
    // The landscape grows into the hint's place, which would move a handle away
    // from the finger on it, so the hint stays until the reader lets go.
    if (held > 0) return;
    hint.inert = memory.isOver(HINT, actions.map(nameOf));
    // One that's going away keeps its words while it fades.
    if (hint.inert) return;
    for (const action of actions) action.hidden = memory.isDone(nameOf(action));
  }
  show();
  view.addEventListener("gotpointercapture", () => {
    held += 1;
  });
  view.addEventListener("lostpointercapture", () => {
    held -= 1;
    show();
  });

  return function markDone(action: LandscapeAction) {
    if (hint.inert || !hint.checkVisibility()) return;
    memory.used(HINT, [action]);
    show();
  };
}
