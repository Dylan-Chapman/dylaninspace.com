/** Keeps the browser's history in step with the viewer, so the back button closes it. */
import { navigate } from "astro:transitions/client";

/**
 * Adds a step to the history for opening the viewer, or for going somewhere
 * else inside it. Each step counts how many of the viewer's come before it,
 * so closing can go back over all of them at once.
 */
export function addViewerStep(address: string) {
  // Going to the address the page is already at adds nothing to the history,
  // as when the viewer is opened again before it has finished closing.
  if (new URL(address, location.href).href === location.href) return;
  const viewerSteps = (history.state?.viewerSteps ?? 0) + 1;
  // Only the part after the # changes, because Astro's page transitions load
  // the page again on any other step back.
  navigate(address).then(() =>
    history.replaceState({ ...history.state, viewerSteps }, ""),
  );
}

// Changing the address in place adds no step, so the back button still closes
// the viewer rather than retracing the reader's travels.
export function replaceAddress(address: string) {
  history.replaceState(history.state, "", address);
}

// Without the search, the next address would count as another page, and load it.
const removeAddress = () => replaceAddress(location.pathname + location.search);

/**
 * Leaves the viewer's address, going back over every step the viewer added.
 * A page opened straight into the viewer, or whose address the reader
 * changed while it was open, was at a viewer's address before those steps,
 * so there the part after the # comes off too.
 */
export function leaveViewerSteps(isViewerAddress: (hash: string) => boolean) {
  const steps = history.state?.viewerSteps;
  if (!steps) return removeAddress();
  // Captured, so the address is gone before the viewer's own listener could
  // open it again.
  window.addEventListener(
    "popstate",
    () => isViewerAddress(location.hash) && removeAddress(),
    { once: true, capture: true },
  );
  history.go(-steps);
}
