/** Switches the viewer between the photograph and its 3D view. */
import type { Controls, Scene, View } from "../depth/depth-view";
import { partsOf } from "./viewer-parts";

type OpenView = {
  goTo(view: View): void;
  showLabels(on: boolean): void;
  close(): void;
};

export function depthSwitch(
  dialog: HTMLDialogElement,
  toggle: HTMLButtonElement,
  photograph: { src: string; width: number; height: number },
  onRest: (view: View) => void,
) {
  const part = partsOf(dialog);
  const loadingLine = part("depth-loading");
  const hint = part("depth-hint");
  const controls: Controls = {
    stage: part("depth-stage"),
    slider: part<HTMLInputElement>("depth-slider"),
    scale: part("depth-scale"),
    distance: part("depth-distance"),
    marks: part("star-marks"),
    about: part("star-about"),
    range: part("star-range"),
  };
  const scene: Scene = {
    ...JSON.parse(dialog.dataset.depth!),
    others: JSON.parse(dialog.dataset.objects ?? "[]"),
    photograph: photograph.src,
    width: photograph.width,
    height: photograph.height,
  };

  let shown = false;
  let labeled = false;
  let opened: Promise<OpenView | undefined> | undefined;
  let loading: AbortController | undefined;
  let loads = 0;

  const hideAll = (selector: string, hidden: boolean) => {
    for (const part of dialog.querySelectorAll<HTMLElement>(selector))
      part.hidden = hidden;
  };
  function showParts(depth: boolean) {
    shown = depth;
    hideAll("[data-photo-only]", depth);
    hideAll("[data-depth-only]", !depth);
    toggle.setAttribute("aria-pressed", String(depth));
  }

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
      const open = await openDepthView(
        scene,
        controls,
        view,
        (rested) => {
          if (shown) onRest(rested);
        },
        cancel,
      );
      if (isLatest()) loadingLine.hidden = true;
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
    if (shown) {
      if (view) opened?.then((open) => open?.goTo(view));
      return;
    }
    showParts(true);
    loadingLine.textContent = "Loading the 3D view…";
    loadingLine.hidden = false;
    // Where the toolbar shows no hint, a hint over the stage stays until the
    // reader first presses on it.
    hint.hidden = false;
    controls.stage.addEventListener("pointerdown", () => (hint.hidden = true), {
      once: true,
    });
    loading = new AbortController();
    opened = load(view, loading.signal);
  }

  function hide() {
    if (!shown) return;
    showParts(false);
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
    show,
    hide,
  };
}
