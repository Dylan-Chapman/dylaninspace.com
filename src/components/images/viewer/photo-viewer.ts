/** Opens an image's photograph in the viewer, and keeps the viewer in step with the address. */
import type { View } from "../depth/depth-view";
import { offersTrip } from "../offers-trip";
import { depthSwitch } from "./depth-switch";
import { fitToScreen } from "./fit-to-screen";
import { fullSizeLoader } from "./full-size";
import { photoGestures } from "./photo-gestures";
import { photoKeys } from "./photo-keys";
import { photoZoom } from "./photo-zoom";
import {
  DEPTH_ADDRESS,
  PHOTO_ADDRESS,
  depthAddressOf,
  isDepthAddress,
  isViewerAddress,
  viewIn,
} from "./viewer-address";
import {
  addViewerStep,
  leaveViewerStep,
  replaceAddress,
} from "./viewer-history";
import { partsOf } from "./viewer-parts";

function setUp(
  link: HTMLAnchorElement,
  dialog: HTMLDialogElement,
  leavingPage: AbortSignal,
) {
  const part = partsOf(dialog);
  const stage = part("stage");
  const photo = part<HTMLImageElement>("photo");
  const shown = link.querySelector("img");
  const photograph = {
    src: link.href,
    width: Number(link.dataset.width),
    height: Number(link.dataset.height),
  };

  const zoom = photoZoom(
    {
      stage,
      photo,
      level: part("zoom-level"),
      zoomInButton: part("zoom-in"),
      zoomOutButton: part("zoom-out"),
      switchButton: part("zoom-toggle"),
    },
    { ...photograph, shown },
  );
  photoGestures(stage, photo, zoom, () => dialog.close());
  const pressKey = photoKeys(stage, zoom);
  const loadFullSize = fullSizeLoader(
    photo,
    part("loading"),
    shown,
    photograph.src,
  );

  // The 3D view is drawn with WebGL2. A browser without it gets no 3D button,
  // no "View in 3D" link, and treats a 3D view's address as any other.
  const depthButton = dialog.querySelector<HTMLButtonElement>(
    "[data-depth-toggle]",
  );
  const has3d = depthButton !== null && "WebGL2RenderingContext" in window;
  if (!has3d) depthButton?.remove();
  const depth = has3d
    ? depthSwitch(dialog, depthButton, photograph, (view) => {
        // Whenever the reader stops moving or chooses a star, the address
        // says where they are, so copying it shares the same view.
        if (isDepthAddress(location.hash)) replaceAddress(depthAddressOf(view));
      })
    : undefined;
  const showDepth = (on: boolean, view?: View) =>
    on ? depth?.show(view) : depth?.hide();

  let whileOpen: AbortController | undefined;
  function open() {
    loadFullSize();
    document.documentElement.style.overflow = "hidden";
    dialog.showModal();
    whileOpen = new AbortController();
    fitToScreen(dialog, whileOpen.signal);
    zoom.start();
    // Focus the viewer itself, so its keys work at once. Its first button,
    // Zoom out, loses focus to the page once it's disabled.
    dialog.focus();
  }

  dialog.addEventListener("close", () => {
    document.documentElement.style.overflow = "";
    zoom.stop();
    whileOpen?.abort();
    depth?.hide();
    if (isViewerAddress(location.hash, has3d)) leaveViewerStep();
  });

  const openFrom = (opener: HTMLAnchorElement, in3d: boolean, view?: View) =>
    opener.addEventListener("click", (event) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey
      )
        return;
      event.preventDefault();
      open();
      showDepth(in3d, view);
      addViewerStep(in3d ? depthAddressOf(view ?? {}) : PHOTO_ADDRESS);
    });
  openFrom(link, false);
  const depthOpener = document.querySelector<HTMLElement>("[data-depth-open]");
  if (depthOpener && has3d) {
    depthOpener.hidden = false;
    openFrom(depthOpener.querySelector("a")!, true);
  }
  const tripOpener = document.querySelector<HTMLElement>("[data-trip-open]");
  const hasTrip =
    has3d &&
    JSON.parse(dialog.dataset.depth ?? "{}").sky !== undefined &&
    offersTrip();
  if (tripOpener && hasTrip) {
    tripOpener.hidden = false;
    openFrom(tripOpener.querySelector("a")!, true, { sky: 0 });
    for (const chart of document.querySelectorAll<SVGElement>(
      "[data-label-with-trip]",
    )) {
      chart.setAttribute("aria-label", chart.dataset.labelWithTrip!);
    }
  } else {
    // Without the trip, the second panel shows to everyone again.
    for (const part of document.querySelectorAll("[data-replaced-by-trip]")) {
      part.removeAttribute("data-replaced-by-trip");
    }
  }

  const followAddress = () => {
    const hash = location.hash;
    const wanted = isViewerAddress(hash, has3d);
    if (wanted && !dialog.open) open();
    if (!wanted && dialog.open) dialog.close();
    if (wanted) showDepth(isDepthAddress(hash), viewIn(hash));
  };
  window.addEventListener("popstate", followAddress, { signal: leavingPage });
  window.addEventListener("hashchange", followAddress, { signal: leavingPage });
  followAddress();

  part("close").addEventListener("click", () => dialog.close());
  depthButton?.addEventListener("click", () => {
    depth?.toggle();
    replaceAddress(depth?.shown ? DEPTH_ADDRESS : PHOTO_ADDRESS);
  });
  dialog.addEventListener("keydown", (event) => {
    // The 3D view has keys of its own.
    if (!depth?.shown && pressKey(event.key)) event.preventDefault();
  });
}

// Astro sends this after the first load and after each page transition, which
// brings in a new page with its own viewer.
document.addEventListener("astro:page-load", () => {
  const leaving = new AbortController();
  document.addEventListener("astro:before-swap", () => leaving.abort(), {
    once: true,
  });
  for (const dialog of document.querySelectorAll<HTMLDialogElement>(
    "dialog[data-photo-viewer]",
  )) {
    const link = document.querySelector<HTMLAnchorElement>(
      `[data-photo-viewer-open="${dialog.id}"]`,
    );
    if (link && !dialog.dataset.ready) {
      dialog.dataset.ready = "";
      setUp(link, dialog, leaving.signal);
    }
  }
});
