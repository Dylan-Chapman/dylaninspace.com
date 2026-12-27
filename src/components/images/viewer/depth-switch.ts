/** Opens and closes the viewer's 3D view, which the viewer shows in its stage. */
import type { PhotoFile } from "@/utils/photo-files";
import type { Controls, Departure, Scene } from "../depth/depth-view";
import type { LoadedDepth } from "../depth/load-depth";
import type { Keeping } from "../depth/going-on";
import type { View } from "../shared/view";
import {
  destinationsOf,
  lightYearsTo,
  placeOnWayTo,
  sceneSetAt,
  type Destination,
} from "../depth/object-trip";
import { tripMessages } from "./trip-messages";
import { partsOf } from "./viewer-parts";

type OpenView = {
  goTo(view: View): void;
  listPicks(): void;
  reportNow(): void;
  view(): View;
  showLabels(on: boolean): void;
  leave(how?: { panelStays?: boolean }): Departure;
};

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
    others: [dialog.dataset.objects, dialog.dataset.places].flatMap((list) =>
      JSON.parse(list ?? "[]"),
    ),
    picks: JSON.parse(dialog.dataset.picks ?? "[]"),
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

  const messages = tripMessages(dialog, controls.stage, {
    onShowThere(object) {
      if (!showing) return undefined;
      const last = { from: current, place: showing.open.view().place };
      setAt?.(object, { keeping: "distance" });
      return last;
    },
    onGoBack: (to, place) => setAt?.(to, { place }),
  });
  function noteHeaded() {
    if (current === photographed) messages.hideHeaded();
    else messages.sayHeaded(current);
  }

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
      keeping,
      choosing = current?.to === undefined,
    }: { departure?: Departure; keeping?: Keeping; choosing?: boolean } = {},
  ) {
    const { to } = current ?? {};
    const view = openDepthView(
      current ? sceneSetAt(whole, current) : whole,
      loaded,
      controls,
      {
        opening,
        departure,
        keeping,
        distances: current && {
          destinations,
          current,
          choosing,
          onSetOff(to, kept) {
            setAt?.(to, {
              opening: kept,
              keeping: "size",
              choosing: true,
            });
            noteHeaded();
          },
          onPoint: sayHeaded,
          onNotice: (object) =>
            object ? messages.offerToShow(object) : messages.hideOffer(),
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
      setAt = (to, { opening: next, place, keeping, choosing }) => {
        const { group, star, object, worthFinding } = opened.open.view();
        opening = next ?? { group, star, object, worthFinding, place };
        messages.hideOffer();
        const departure = opened.open.leave({ panelStays: true });
        head(to);
        opened.open = open(view, loaded, { departure, keeping, choosing });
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
  // Sets the photograph at another distance, once the view has loaded,
  // `keeping` its size or the reader's distance from Earth, or with the
  // reader at `place`, or at Earth without one. `opening` also changes what's
  // chosen. While they're `choosing`, traveling toward another object still
  // changes the distance.
  let setAt:
    | ((
        to: Destination,
        how: {
          opening?: View;
          place?: View["place"];
          keeping?: Keeping;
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
    messages.hideHeaded();
    messages.hideOffer();
    // A view still loading stops, and one that has opened closes.
    loading?.abort();
    showing?.open.leave();
    showing?.loaded.close();
    showing = undefined;
    setAt = undefined;
    // The photograph's panel offers every trip.
    delete dialog.dataset.tripTo;
  }

  return {
    get shown() {
      return shown;
    },
    showLabels(on: boolean) {
      labeled = on;
      showing?.open.showLabels(on);
    },
    /** Lists what's worth finding, going back to Earth, or as soon as the view has loaded. */
    listPicks() {
      if (showing) showing.open.listPicks();
      else opening = { worthFinding: true };
    },
    /** Reports what the reader is looking at now, even while they're moving. */
    reportNow: () => showing?.open.reportNow(),
    /**
     * Where the reader would be if they went on toward another object from
     * here, or nothing at Earth.
     */
    placeOnTrip(to: string) {
      const place = showing?.open.view().place;
      const next = destinations.find((destination) => destination.to === to);
      return place && next && placeOnWayTo(place, current, next);
    },
    show,
    hide,
  };
}
