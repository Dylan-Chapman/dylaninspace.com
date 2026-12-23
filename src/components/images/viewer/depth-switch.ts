/** Opens and closes the viewer's 3D view, which the viewer shows in its stage. */
import { capitalized } from "@/utils/other-objects";
import type { PhotoFile } from "@/utils/photo-files";
import type { Controls, Departure, Scene } from "../depth/depth-view";
import type { LoadedDepth } from "../depth/load-depth";
import type { View } from "../shared/view";
import {
  destinationsOf,
  lightYearsSetAt,
  lightYearsTo,
  sceneSetAt,
  type Destination,
} from "../depth/object-trip";
import { partsOf } from "./viewer-parts";

type OpenView = {
  goTo(view: View): void;
  reportNow(): void;
  view(): View;
  showLabels(on: boolean): void;
  leave(how?: { panelStays?: boolean }): Departure;
};

// How long the note about where the reader is headed shows, in milliseconds:
// long enough to read it twice, since the stars are streaming past too.
const NOTE_MS = 6000;
// The way back to the last distance shows longer, since the reader is watching
// the photograph move away first.
const WAY_BACK_MS = 10000;

export function depthSwitch(
  dialog: HTMLDialogElement,
  photograph: { files: PhotoFile[]; width: number; height: number },
  {
    onRest,
  }: {
    /** Called with what the reader is looking at, whenever they stop moving or choose something. */
    onRest: (view: View) => void;
  },
) {
  const part = partsOf(dialog);
  const loadingLine = part("depth-loading");
  const controls: Controls = {
    stage: part("depth-stage"),
    slider: part<HTMLInputElement>("depth-slider"),
    scale: part("depth-scale"),
    distance: part("depth-distance"),
    marks: part("star-marks"),
    about: part("chosen-panel"),
    range: part("star-range"),
  };
  const whole: Scene = {
    ...JSON.parse(dialog.dataset.depth!),
    others: JSON.parse(dialog.dataset.objects ?? "[]"),
    photograph: photograph.files,
    width: photograph.width,
    height: photograph.height,
  };
  // Where the photograph can be set, the photographed object's distance first.
  const destinations = destinationsOf(whole);
  const [photographed] = destinations;
  let current = photographed;
  part("depth-destination").hidden = !destinations.length;

  /** Sets where the reader is headed, and says so under the stage. */
  function head(to: Destination) {
    current = to;
    sayHeaded(to);
    if (to.to) dialog.dataset.tripTo = to.to;
    else delete dialog.dataset.tripTo;
  }

  let said: Destination | undefined;
  function sayHeaded(to: Destination) {
    if (to === said) return;
    said = to;
    const distance = document.createElement("span");
    distance.className = "max-sm:hidden";
    distance.textContent = `, ${lightYearsTo(to)}`;
    part("depth-destination-name").replaceChildren(to.label, distance);
  }

  // Says where the reader is headed as they set off toward another object
  // than the photographed one.
  const headedNote = part("headed-note");
  let noteTimer = 0;
  function noteHeaded() {
    clearTimeout(noteTimer);
    delete headedNote.dataset.shown;
    if (current === photographed) return;
    headedNote.textContent = `Traveling to ${current.name}, ${lightYearsTo(current)} away`;
    headedNote.dataset.shown = "";
    noteTimer = window.setTimeout(hideNote, NOTE_MS);
  }
  function hideNote() {
    clearTimeout(noteTimer);
    delete headedNote.dataset.shown;
  }

  // Says when the object the reader is looking at is shown at another's
  // distance, with a button that sets the photograph at its own, and then one
  // that sets it back.
  const setDistance = part("set-distance");
  const setDistanceButton = part<HTMLButtonElement>("set-distance-button");
  let offered: Destination | undefined;
  let offerTimer = 0;
  // Where the reader was before the photograph moved, when the button offers
  // to go back there.
  let before: View["place"];
  function notice(object: Destination | undefined) {
    if (!object) return hideOffer();
    offer(
      object,
      `${capitalized(object.name)} ${object.several ? "are" : "is"} really ${lightYearsTo(object)} away.`,
      `Show ${object.several ? "them" : "it"} there`,
    );
  }
  function offer(to: Destination, text: string, button: string) {
    clearTimeout(offerTimer);
    hideNote();
    offered = to;
    before = undefined;
    part("set-distance-text").textContent = text;
    setDistanceButton.textContent = button;
    setDistance.dataset.shown = "";
  }
  function hideOffer() {
    clearTimeout(offerTimer);
    offered = undefined;
    // The button goes away, so the viewer's keys need the focus.
    if (document.activeElement === setDistanceButton) dialog.focus();
    delete setDistance.dataset.shown;
  }
  setDistanceButton.addEventListener("click", () => {
    if (!offered) return;
    if (before) return setAt?.(offered, { place: before });
    const from = current;
    const place = showing?.open.view().place;
    setAt?.(offered, { staying: true });
    offer(
      from,
      `Now shown at ${lightYearsSetAt(current)}${current.between ? ", midway between them" : ""}.`,
      `Back to ${lightYearsSetAt(from)}`,
    );
    before = place;
    offerTimer = window.setTimeout(hideOffer, WAY_BACK_MS);
  });
  // The button sits over the stage, so scrolling on it still travels.
  setDistanceButton.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      controls.stage.dispatchEvent(new WheelEvent(event.type, event));
    },
    { passive: false },
  );

  let shown = false;
  let labeled = false;
  // What the 3D view draws, once it has loaded, and the view that shows it.
  let showing: { loaded: LoadedDepth; open: OpenView } | undefined;
  // Where a view that's still loading is to open.
  let opening: View | undefined;
  let loading: AbortController | undefined;
  let loads = 0;

  /** Opens the view with the photograph set at the current distance, on what has loaded. */
  function open(
    { openDepthView }: typeof import("../depth/depth-view"),
    loaded: LoadedDepth,
    {
      departure,
      staying,
      choosing = current?.to === undefined,
    }: { departure?: Departure; staying?: boolean; choosing?: boolean } = {},
  ) {
    const { to } = current ?? {};
    const view = openDepthView(
      current ? sceneSetAt(whole, current) : whole,
      loaded,
      controls,
      {
        opening,
        departure,
        staying,
        distances: current && {
          destinations,
          current,
          choosing,
          onSetOff(to, kept) {
            setAt?.(to, { opening: kept, choosing: true });
            noteHeaded();
          },
          onPoint: sayHeaded,
          onNotice: notice,
        },
        onRest: (rested) => onRest(to ? { ...rested, to } : rested),
      },
    );
    view.showLabels(labeled);
    return view;
  }

  // Switching off and on again starts a new load before the last one ends, so
  // only the latest one hides the loading line or shows its error.
  async function load(cancel: AbortSignal) {
    const load = ++loads;
    const isLatest = () => load === loads;
    try {
      const [view, { loadDepth }] = await Promise.all([
        import("../depth/depth-view"),
        import("../depth/load-depth"),
      ]);
      const loaded = await loadDepth(whole, controls.stage, cancel);
      loadingLine.hidden = true;
      const opened = { loaded, open: open(view, loaded) };
      setAt = (to, { opening: next, place, staying, choosing }) => {
        const { group, star, object } = opened.open.view();
        opening = next ?? { group, star, object, place };
        notice(undefined);
        const departure = opened.open.leave({ panelStays: true });
        head(to);
        opened.open = open(view, loaded, { departure, staying, choosing });
      };
      showing = opened;
    } catch (error) {
      if (cancel.aborted) return;
      console.error(error);
      if (isLatest()) {
        loadingLine.textContent =
          error instanceof Error && error.name === "UnsupportedError"
            ? error.message
            : "The 3D view didn’t load.";
      }
    }
  }
  // Sets the photograph at another distance, once the view has loaded, with
  // the reader where the photograph looks the same size, or `staying` where
  // they are, or at `place`. `opening` also changes what's chosen. While
  // they're `choosing`, traveling toward another object still changes it.
  let setAt:
    | ((
        to: Destination,
        how: {
          opening?: View;
          place?: View["place"];
          staying?: boolean;
          choosing?: boolean;
        },
      ) => void)
    | undefined;

  /** Shows the 3D view, opening on `view`, or going there if it's already shown. */
  function show(view?: View) {
    const wanted =
      destinations.find(({ to }) => to === view?.to) ?? photographed;
    if (showing) {
      if (wanted !== current) {
        setAt?.(wanted, { opening: view ?? {} });
        noteHeaded();
      } else if (view) showing.open.goTo(view);
      return;
    }
    if (wanted) head(wanted);
    opening = view;
    if (shown) return;
    shown = true;
    loadingLine.textContent = "Loading the 3D view…";
    loadingLine.hidden = false;
    loading = new AbortController();
    void load(loading.signal);
  }

  function hide() {
    if (!shown) return;
    shown = false;
    hideNote();
    notice(undefined);
    // A view still loading stops, and one that has opened closes.
    loading?.abort();
    showing?.open.leave();
    showing?.loaded.close();
    showing = undefined;
    setAt = undefined;
  }

  return {
    get shown() {
      return shown;
    },
    showLabels(on: boolean) {
      labeled = on;
      showing?.open.showLabels(on);
    },
    /** Reports what the reader is looking at now, even while they're moving. */
    reportNow: () => showing?.open.reportNow(),
    show,
    hide,
  };
}
