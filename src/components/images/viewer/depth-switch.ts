/** Opens and closes the viewer's 3D view, which the viewer shows in its stage. */
import { markName } from "@/utils/depth-scale";
import type { PhotoFile } from "@/utils/photo-files";
import type { Controls, Scene } from "../depth/depth-view";
import type { View } from "../shared/view";
import { destinationsOf, sceneForTrip } from "../depth/object-trip";
import { partsOf } from "./viewer-parts";

type OpenView = {
  goTo(view: View): void;
  reportNow(): void;
  showLabels(on: boolean): void;
  close(): void;
};

export function depthSwitch(
  dialog: HTMLDialogElement,
  photograph: { files: PhotoFile[]; width: number; height: number },
  {
    onRest,
    onDestination,
  }: {
    /** Called with what the reader is looking at, whenever they stop moving or choose something. */
    onRest: (view: View) => void;
    /** Called when the reader chooses another trip, with the object it goes to, or nothing for the photographed one. */
    onDestination: (to: string | undefined) => void;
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
  const destinations = destinationsOf(whole);
  const destinationChoice = part<HTMLSelectElement>("depth-destination");
  part("depth-destinations").hidden = !destinations.length;
  const destinationShown = part("depth-destination-shown");
  const away = (distance: number) =>
    `${markName(Number(distance.toPrecision(2)))} light-years`;
  destinationChoice.append(
    ...destinations.map(
      ({ to, name, distance }) =>
        new Option(`${name}, ${away(distance)}`, to ?? ""),
    ),
  );
  // Each gives its distance, which shows why each is a trip of its own,
  // except in the choice itself on a phone, where only the name fits.
  function showDestination() {
    const { name, distance } = destinations[destinationChoice.selectedIndex];
    const distanceText = document.createElement("span");
    distanceText.className = "max-sm:hidden";
    distanceText.textContent = `, ${away(distance)}`;
    destinationShown.replaceChildren(name, distanceText);
  }
  destinationChoice.addEventListener("change", () =>
    onDestination(destinationChoice.value || undefined),
  );

  let shown = false;
  let labeled = false;
  let opened: Promise<OpenView | undefined> | undefined;
  // The view itself, once it has loaded.
  let current: OpenView | undefined;
  let loading: AbortController | undefined;
  let loads = 0;
  // The object the trip that's showing goes to, if it goes to one alone.
  let to: string | undefined;

  // Switching off and on again starts a new load before the last one ends, so
  // only the latest one hides the loading line or shows its error.
  async function load(
    view: View | undefined,
    cancel: AbortSignal,
  ): Promise<OpenView | undefined> {
    const load = ++loads;
    const isLatest = () => load === loads;
    try {
      const { openDepthView } = await import("../depth/depth-view");
      const trip = to;
      const open = await openDepthView(
        (trip && sceneForTrip(whole, trip)) || whole,
        controls,
        view,
        (rested) => {
          if (shown) onRest(trip ? { ...rested, to: trip } : rested);
        },
        cancel,
      );
      if (isLatest()) {
        loadingLine.hidden = true;
        if (shown) current = open;
      }
      open.showLabels(labeled);
      return open;
    } catch (error) {
      if (cancel.aborted) return undefined;
      console.error(error);
      if (isLatest()) {
        loadingLine.textContent =
          error instanceof Error && error.name === "UnsupportedError"
            ? error.message
            : "The 3D view didn’t load.";
      }
      return undefined;
    }
  }

  /** Shows the 3D view, opening on `view`, or gliding there if it's already shown. */
  function show(view?: View) {
    const wanted =
      view?.to && sceneForTrip(whole, view.to) ? view.to : undefined;
    if (shown && wanted === to) {
      if (view) opened?.then((open) => open?.goTo(view));
      return;
    }
    // Another trip is another scene, so the view opens again.
    hide();
    to = wanted;
    if (to) dialog.dataset.tripTo = to;
    else delete dialog.dataset.tripTo;
    destinationChoice.value = to ?? "";
    if (destinations.length) showDestination();
    shown = true;
    loadingLine.textContent = "Loading the 3D view…";
    loadingLine.hidden = false;
    loading = new AbortController();
    opened = load(view, loading.signal);
  }

  function hide() {
    if (!shown) return;
    shown = false;
    current = undefined;
    // A view still loading stops, and one that has opened closes.
    loading?.abort();
    opened?.then((open) => open?.close());
    opened = undefined;
  }

  return {
    get shown() {
      return shown;
    },
    showLabels(on: boolean) {
      labeled = on;
      opened?.then((open) => open?.showLabels(on));
    },
    /** Reports what the reader is looking at now, even while they're moving. */
    reportNow: () => current?.reportNow(),
    show,
    hide,
  };
}
