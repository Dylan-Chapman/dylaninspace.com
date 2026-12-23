/** Shows the 3D view's messages about its trips over the stage: where the reader is headed, and when an object is shown at another's distance. */
import { capitalized } from "@/utils/other-objects";
import {
  lightYearsSetAt,
  lightYearsTo,
  type Destination,
} from "../depth/object-trip";
import type { View } from "../shared/view";
import { partsOf } from "./viewer-parts";

// How long the note about where the reader is headed shows, in milliseconds:
// long enough to read it twice, since the stars are streaming past too.
const NOTE_MS = 6000;
// The way back to the last distance shows longer, since the reader is watching
// the photograph move away first.
const WAY_BACK_MS = 10000;

type Place = View["place"];

export function tripMessages(
  dialog: HTMLDialogElement,
  stage: HTMLElement,
  {
    onShowThere,
    onGoBack,
  }: {
    /** Called when the reader asks for the photograph at an object's own distance. Returns where it was set and where they were, for the way back. */
    onShowThere: (
      object: Destination,
    ) => { from: Destination; place: Place } | undefined;
    /** Called when the reader asks for the last distance again, with where they were then. */
    onGoBack: (to: Destination, place: Place) => void;
  },
) {
  const part = partsOf(dialog);

  const headedNote = part("headed-note");
  let noteTimer = 0;
  function hideHeaded() {
    clearTimeout(noteTimer);
    delete headedNote.dataset.shown;
  }

  const offer = part("set-distance");
  const offerButton = part<HTMLButtonElement>("set-distance-button");
  let accept: (() => void) | undefined;
  let offerTimer = 0;
  function showOffer(text: string, button: string, onAccept: () => void) {
    clearTimeout(offerTimer);
    hideHeaded();
    accept = onAccept;
    part("set-distance-text").textContent = text;
    offerButton.textContent = button;
    offer.dataset.shown = "";
  }
  function hideOffer() {
    clearTimeout(offerTimer);
    accept = undefined;
    // The button goes away, so the viewer's keys need the focus.
    if (document.activeElement === offerButton) dialog.focus();
    delete offer.dataset.shown;
  }
  offerButton.addEventListener("click", () => accept?.());
  // The button sits over the stage, so scrolling on it still travels.
  offerButton.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      stage.dispatchEvent(new WheelEvent(event.type, event));
    },
    { passive: false },
  );

  function showThere(object: Destination) {
    const last = onShowThere(object);
    if (!last) return;
    const { from, place } = last;
    const midway = object.between ? ", midway between them" : "";
    showOffer(
      `Now shown at ${lightYearsSetAt(object)}${midway}.`,
      `Back to ${lightYearsSetAt(from)}`,
      () => onGoBack(from, place),
    );
    offerTimer = window.setTimeout(hideOffer, WAY_BACK_MS);
  }

  return {
    /** Says for a moment where the reader is headed. */
    sayHeaded(to: Destination) {
      hideHeaded();
      headedNote.textContent = `Traveling to ${to.name}, ${lightYearsTo(to)} away`;
      headedNote.dataset.shown = "";
      noteTimer = window.setTimeout(hideHeaded, NOTE_MS);
    },
    hideHeaded,
    /** Says how far away an object shown at another's distance really is, and offers to show it there. */
    offerToShow(object: Destination) {
      const [are, them] = object.between ? ["are", "them"] : ["is", "it"];
      showOffer(
        `${capitalized(object.name)} ${are} really ${lightYearsTo(object)} away.`,
        `Show ${them} there`,
        () => showThere(object),
      );
    },
    hideOffer,
  };
}
