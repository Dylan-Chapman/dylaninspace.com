/** Opens a viewer over the whole screen, and gives the page back once it closes. */
import { fitToScreen } from "./fit-to-screen";

export function openFullScreen(dialog: HTMLDialogElement) {
  const whileOpen = new AbortController();
  document.documentElement.style.overflow = "hidden";
  dialog.showModal();
  fitToScreen(dialog, whileOpen.signal);
  dialog.addEventListener(
    "close",
    () => {
      document.documentElement.style.overflow = "";
      whileOpen.abort();
    },
    { once: true },
  );
}
