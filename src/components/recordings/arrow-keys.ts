/** Keeps the arrow keys for a recording's viewer, apart from a control the reader is using from the keyboard. */
import {
  isPlainKey,
  isViewerKey,
} from "@/components/common/viewer/viewer-keys";

/** The timeline gives up its own arrow keys, so they do the same wherever the reader last clicked. */
export const isForViewer = (event: KeyboardEvent) =>
  isViewerKey(event) ||
  (isPlainKey(event) && (event.target as Element).matches("[data-seek]"));

/** Gives the viewer its arrow keys back once the reader lets go of another slider. One reached with the keyboard keeps them. */
export function leaveSlidersOnceMoved(viewer: HTMLElement) {
  // Clicking a handle also clicks the slider in it. Moving a slider with the
  // keys doesn't.
  viewer.addEventListener("click", ({ target }) => {
    if ((target as Element).matches("input:not([data-seek])")) viewer.focus();
  });
}
