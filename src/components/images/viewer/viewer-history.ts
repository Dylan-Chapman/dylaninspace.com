/** Keeps the browser's history in step with the viewer, so the back button closes it. */
import { navigate } from "astro:transitions/client";

export function addViewerStep(address: string) {
  // Only the part after the # changes, because Astro's page transitions load
  // the page again on any other step back. The step is marked, so closing
  // goes back over this step and not one the reader added to the address.
  navigate(address).then(() =>
    history.replaceState({ ...history.state, viewerStep: true }, ""),
  );
}

// Changing the address in place adds no step, so the back button still closes
// the viewer rather than retracing the reader's travels.
export function replaceAddress(address: string) {
  history.replaceState(history.state, "", address);
}

// A page opened straight into the viewer, or whose address the reader changed
// while it was open, has no step of the viewer's to go back over, so only the
// part after the # comes off.
export function leaveViewerStep() {
  if (history.state?.viewerStep) history.back();
  else history.replaceState(history.state, "", location.pathname);
}
