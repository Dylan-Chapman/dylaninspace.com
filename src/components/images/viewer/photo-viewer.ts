/** Opens an image's photograph in the viewer, and keeps the viewer in step with the address. */
import type { ObjectInView } from "@/utils/other-objects";
import type { PhotoFile } from "@/utils/photo-files";
import type { View } from "../depth/depth-view";
import { offersTrip } from "../offers-trip";
import { depthSwitch } from "./depth-switch";
import { fitToScreen } from "./fit-to-screen";
import { skyLookup } from "../sky-lookup";
import { photoGestures } from "./photo-gestures";
import { photoKeys } from "./photo-keys";
import { photoLabels } from "./photo-labels";
import { labelChoices } from "../panel/label-choices";
import { placeLabels } from "./photo-names";
import { photoZoom } from "./photo-zoom";
import { sharperPhoto } from "./sharper-photo";
import { viewerHints } from "./viewer-hints";
import {
  depthAddressOf,
  isDepthAddress,
  isPhotoAddress,
  isViewerAddress,
  labelsIn,
  photoAddressOf,
  viewIn,
  withLabels,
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
    width: Number(link.dataset.width),
    height: Number(link.dataset.height),
    files: JSON.parse(link.dataset.files!) as PhotoFile[],
  };

  const zoom = photoZoom(
    {
      stage,
      photo,
      level: part("zoom-level"),
      zoomInButton: part("zoom-in"),
      zoomOutButton: part("zoom-out"),
      switchButton: part("zoom-toggle"),
      marks: dialog.querySelector<HTMLElement>("[data-photo-marks]"),
    },
    { ...photograph, shown },
  );
  // The labels shown on the page while the photograph is pointed at, which
  // leave out the galaxies behind.
  const pageLabels = link.querySelector<HTMLElement>("[data-page-labels]");
  if (pageLabels) {
    const objects = (
      JSON.parse(dialog.dataset.objects ?? "[]") as ObjectInView[]
    ).filter((object) => !object.behind);
    const labeling = labelChoices(dialog);
    const placePageLabels = () => {
      const scale = pageLabels.offsetWidth / photograph.width;
      pageLabels.style.setProperty("--ring-scale", String(scale));
      placeLabels(pageLabels, objects, photograph, scale, labeling.isNameBelow);
    };
    const resizes = new ResizeObserver(placePageLabels);
    resizes.observe(pageLabels);
    labeling.listen(
      (choice) => choice === "namesBelow" && placePageLabels(),
      leavingPage,
    );
    leavingPage.addEventListener("abort", () => resizes.disconnect());
  }

  let labeled = false;
  // Choosing an object or a star on the photograph puts it in the address,
  // so copying it shares the photograph with it chosen. A link from the
  // text chooses its object before the viewer adds its step to the history,
  // so the page's own address is left alone; otherwise closing the viewer
  // would go back to the page before.
  const labels = photoLabels(dialog, zoom, () => {
    if (isPhotoAddress(location.hash))
      replaceAddress(withLabels(photoAddressOf(labels.view()), labeled));
  });
  const lookup = skyLookup(
    stage,
    (point) => {
      const { scale, x, y } = zoom.placement;
      return [(point.x - x) / scale, (point.y - y) / scale];
    },
    leavingPage,
  );
  photoGestures(stage, photo, zoom, {
    onTap: (event) => lookup.tap(event) || labels.tap(event),
    onTapBeside: () => dialog.close(),
  });
  const pressKey = photoKeys(stage, zoom);
  viewerHints(dialog, leavingPage);
  const controlsCard = dialog.querySelector<HTMLElement>(
    "[data-viewer-controls]",
  )!;
  const loadSharper = sharperPhoto(photo, part("loading"), shown, photograph);
  const longest = Math.max(photograph.width, photograph.height);
  let needed = 0;
  const loadIfShown = () => {
    if (!depth?.shown) loadSharper(needed);
  };
  zoom.whenScaled((scale) => {
    needed = scale * longest * window.devicePixelRatio;
    // Opening the viewer fits the photograph before choosing which view to
    // show, so wait until then; the 3D view has files of its own.
    queueMicrotask(loadIfShown);
  });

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
        if (isDepthAddress(location.hash))
          replaceAddress(withLabels(depthAddressOf(view), labeled));
      })
    : undefined;
  // The panel is shared by the two views, so each lets go of it before the
  // other takes it.
  function showDepth(on: boolean, view: View = {}) {
    if (on) {
      labels.leave();
      depth?.show(view);
    } else {
      depth?.hide();
      labels.showView(view);
      loadIfShown();
    }
  }

  const labelsButton = dialog.querySelector<HTMLButtonElement>(
    "[data-labels-toggle]",
  );
  function showLabels(on: boolean) {
    labeled = on;
    labelsButton?.setAttribute("aria-pressed", String(on));
    labels.show(on);
    depth?.showLabels(on);
  }

  let whileOpen: AbortController | undefined;
  function open() {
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
    labels.leave();
    showLabels(false);
    if (isViewerAddress(location.hash, has3d)) leaveViewerStep();
  });

  const openFrom = (
    opener: HTMLAnchorElement,
    in3d: boolean,
    view?: View,
    labeled = false,
  ) =>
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
      showLabels(labeled);
      showDepth(in3d, view);
      addViewerStep(
        withLabels(
          in3d ? depthAddressOf(view ?? {}) : photoAddressOf(view ?? {}),
          labeled,
        ),
      );
    });
  openFrom(link, false);
  const labelsOpener =
    document.querySelector<HTMLElement>("[data-labels-open]");
  if (labelsOpener) {
    labelsOpener.hidden = false;
    const opener = labelsOpener.querySelector("a")!;
    openFrom(opener, false, viewIn(opener.hash), labelsIn(opener.hash));
  }
  for (const textLink of document.querySelectorAll<HTMLAnchorElement>(
    "a[data-photograph-link]",
  )) {
    textLink.href = textLink.dataset.photographLink!;
    openFrom(textLink, false, viewIn(textLink.hash), labelsIn(textLink.hash));
  }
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
    if (wanted) {
      showLabels(labelsIn(hash));
      showDepth(isDepthAddress(hash), viewIn(hash));
    }
  };
  window.addEventListener("popstate", followAddress, { signal: leavingPage });
  window.addEventListener("hashchange", followAddress, { signal: leavingPage });
  followAddress();

  part("close").addEventListener("click", () => dialog.close());
  // A chosen star or object, and a group a link showed, stay in the other view.
  depthButton?.addEventListener("click", () => {
    const { group, star, object } = depth?.shown
      ? viewIn(location.hash)
      : labels.view();
    const kept = { group, star, object };
    showDepth(!depth?.shown, kept);
    const address = depth?.shown ? depthAddressOf : photoAddressOf;
    replaceAddress(withLabels(address(kept), labeled));
  });
  labelsButton?.addEventListener("click", () => {
    showLabels(!labeled);
    replaceAddress(withLabels(location.hash, labeled));
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "?") {
      controlsCard.togglePopover();
      event.preventDefault();
      return;
    }
    // The 3D view has keys of its own, and Escape deselects there too.
    if (depth?.shown) return;
    if (event.key === "Escape" && labels.chosen) {
      labels.deselect();
      event.preventDefault();
    } else if (
      event.key.toLowerCase() === "n" &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      labels.next(event.shiftKey ? -1 : 1);
      event.preventDefault();
    } else if (pressKey(event.key)) event.preventDefault();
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
