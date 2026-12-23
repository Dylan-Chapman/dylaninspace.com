/** Tells a key meant for a viewer from one meant for the browser or for a control in the viewer. */

type KeyPress = Pick<
  KeyboardEvent,
  "ctrlKey" | "altKey" | "metaKey" | "target"
>;

/** Whether a key is pressed on its own or with Shift. With Ctrl, Alt or Cmd it's the browser's, as Alt and the left arrow go back. */
export const isPlainKey = ({ ctrlKey, altKey, metaKey }: KeyPress) =>
  !ctrlKey && !altKey && !metaKey;

/** Whether a key is the viewer's to answer. A slider, a dropdown and an open card use keys such as the arrows themselves. */
export const isViewerKey = (event: KeyPress) =>
  isPlainKey(event) &&
  !(event.target as Element).closest("input, select, [popover]");

/**
 * Gives the viewer its keys back once the reader picks from a dropdown with the
 * pointer. One used from the keyboard keeps the focus, since the arrow keys may
 * still be stepping through its choices.
 */
export function leaveDropdownsOnceChosen(dialog: HTMLDialogElement) {
  let withPointer = false;
  const listen = (type: string, listener: (event: Event) => void) =>
    dialog.addEventListener(type, listener, { capture: true });
  listen("pointerdown", () => (withPointer = true));
  listen("keydown", () => (withPointer = false));
  dialog.addEventListener("change", (event) => {
    if (withPointer && (event.target as Element).matches("select"))
      dialog.focus();
  });
}

/** Opens and closes the card that lists the viewer's keys when the reader presses ?. */
export function openKeysCard(dialog: HTMLDialogElement) {
  const card = dialog.querySelector<HTMLElement>("[data-keys-card]")!;
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "?") return;
    card.togglePopover();
    event.preventDefault();
  });
}
