/** Opens and closes a viewer in step with the page's address, so its views can be linked to and the back button closes it. */
import { openFullScreen } from "./open-full-screen";
import {
  addViewerStep,
  leaveViewerSteps,
  replaceAddress,
} from "./viewer-history";

interface Viewer {
  /** Whether an address opens this viewer. */
  isAddress: (hash: string) => boolean;
  /** Called each time the viewer opens, before it shows an address. */
  onOpen: () => void;
  /** Shows what an address asks for. */
  show: (hash: string) => void;
  /** Called each time the viewer closes. */
  onClose: () => void;
}

export function viewerInStep(
  dialog: HTMLDialogElement,
  { isAddress, onOpen, show, onClose }: Viewer,
  leavingPage: AbortSignal,
) {
  // The address of what the viewer shows, as the browser writes it.
  let shown = "";
  const willShow = (address: string) => {
    shown = new URL(address, location.href).hash;
  };
  function showAddress(address: string) {
    willShow(address);
    if (!dialog.open) {
      openFullScreen(dialog);
      onOpen();
    }
    show(address);
  }

  function followAddress() {
    const { hash } = location;
    if (!isAddress(hash)) dialog.close();
    // The browser reports the viewer's own steps too, which it already shows.
    else if (!dialog.open || hash !== shown) showAddress(hash);
  }
  window.addEventListener("popstate", followAddress, { signal: leavingPage });
  window.addEventListener("hashchange", followAddress, { signal: leavingPage });

  dialog.addEventListener("close", () => {
    // Browsers report closing a moment late, when it may be open again.
    if (dialog.open) return;
    onClose();
    if (isAddress(location.hash)) leaveViewerSteps(isAddress);
  });
  dialog
    .querySelector("[data-close]")!
    .addEventListener("click", () => dialog.close());

  return {
    followAddress,

    /** Goes to one of the viewer's addresses, opening it if it's closed, with a step in the history to come back from. */
    goTo(address: string) {
      // While it's open, the step comes first, so a change of address as the
      // new view shows can't replace the one the reader is leaving.
      const wasOpen = dialog.open;
      if (wasOpen) {
        // Adding the step reports a change of address at once, which would
        // otherwise show it a first time here and again below.
        willShow(address);
        addViewerStep(address);
      }
      showAddress(address);
      if (!wasOpen) addViewerStep(address);
    },

    /** Changes the address to match what the reader did in the viewer. */
    changeAddress(address: string) {
      // Until the viewer's own step is in the history, this would change the
      // address of the page under it.
      if (!isAddress(location.hash)) return;
      replaceAddress(address);
      shown = location.hash;
    },
  };
}
