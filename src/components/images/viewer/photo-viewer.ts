/** Opens an image's photograph in the viewer, and keeps the viewer in step with the address. */
import { openFullScreen } from "@/components/common/viewer/open-full-screen";
import { isPlainClick } from "@/components/common/viewer/plain-click";
import {
  addViewerStep,
  leaveViewerSteps,
  replaceAddress,
} from "@/components/common/viewer/viewer-history";
import type { ObjectInView } from "@/utils/other-objects";
import type { PhotoFile } from "@/utils/photo-files";
import type { View } from "../shared/view";
import { offersTrip } from "../shared/offers-trip";
import { depthSwitch } from "./depth-switch";
import { photoGestures } from "./photo-gestures";
import { photoKeys } from "./photo-keys";
import { photoLabels } from "./photo-labels";
import { labelChoices } from "../panel/label-choices";
import { placeLabels } from "./photo-names";
import { photoZoom } from "./photo-zoom";
import { sharperPhoto } from "./sharper-photo";
import { sideSwitch } from "./side-switch";
import { viewerHints } from "./viewer-hints";
import {
  addressForStar,
  depthAddressOf,
  isDepthAddress,
  isPhotoAddress,
  labelsIn,
  photoAddressOf,
  sideAddressOf,
  viewerViewIn,
  viewIn,
  withLabels,
  type ViewerView,
} from "../shared/viewer-address";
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
  let showing: ViewerView = "photograph";
  // Choosing an object or a star on the photograph puts it in the address,
  // so copying it shares the photograph with it chosen. A link from the
  // text chooses its object before the viewer adds its step to the history,
  // so the page's own address is left alone; otherwise closing the viewer
  // would go back to the page before.
  const labels = photoLabels(dialog, zoom, () => {
    if (isPhotoAddress(location.hash))
      replaceAddress(withLabels(photoAddressOf(labels.view()), labeled));
  });
  // Imported only in the dev server, so readers don't download it.
  let lookUp: ((event: PointerEvent) => boolean) | undefined;
  if (import.meta.env.DEV)
    void import("../shared/sky-lookup").then(({ skyLookup }) => {
      const photoPixelAt = (point: { x: number; y: number }) => {
        const { scale, x, y } = zoom.placement;
        return [(point.x - x) / scale, (point.y - y) / scale];
      };
      lookUp = skyLookup(stage, photoPixelAt, leavingPage).tap;
    });
  photoGestures(stage, photo, zoom, {
    onTap: (event) => lookUp?.(event) || labels.tap(event),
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
    if (showing === "photograph") loadSharper(needed);
  };
  zoom.whenScaled((scale) => {
    needed = scale * longest * window.devicePixelRatio;
    // Opening the viewer fits the photograph before choosing which view to
    // show, so wait until then; the 3D view has files of its own.
    queueMicrotask(loadIfShown);
  });

  // The 3D view is drawn with WebGL2. A browser without it isn't offered the
  // 3D view, gets no "Travel there in 3D" link, and treats a 3D view's
  // address as any other. With no other view left, the choice of view goes
  // too.
  const viewChoice = dialog.querySelector<HTMLElement>("[data-view-choice]");
  const viewList = viewChoice?.querySelector("select");
  const viewButtons = [
    ...(viewChoice?.querySelectorAll<HTMLButtonElement>("[data-view]") ?? []),
  ];
  const offers = (view: ViewerView) =>
    viewButtons.some((button) => button.dataset.view === view);
  const has3d = offers("3d") && "WebGL2RenderingContext" in window;
  if (!has3d) {
    viewChoice
      ?.querySelectorAll('[data-view="3d"], option[value="3d"]')
      .forEach((part) => part.remove());
  }
  const has = { depth: has3d, side: offers("side") };
  const opensViewer = (hash: string) => viewerViewIn(hash, has) !== undefined;
  const sideStage = dialog.querySelector<HTMLElement>("[data-side-stage]");
  const starsButton = dialog.querySelector<HTMLButtonElement>(
    "[data-stars-toggle]",
  );
  // The side view opens with its stars shown or hidden, as the entry chose.
  const starsAtOpen = starsButton?.getAttribute("aria-pressed") === "true";
  const side =
    has.side && sideStage
      ? sideSwitch(sideStage, () => starsButton?.remove(), leavingPage)
      : undefined;
  function showStars(on: boolean) {
    starsButton?.setAttribute("aria-pressed", String(on));
    side?.showStars(on);
  }
  showStars(starsAtOpen);
  if (!has.depth && !has.side) viewChoice?.remove();
  const depth = has3d
    ? depthSwitch(dialog, photograph, {
        // Whenever the reader stops moving or chooses a star, the address
        // says where they are, so copying it shares the same view.
        onRest(view) {
          if (isDepthAddress(location.hash))
            replaceAddress(withLabels(depthAddressOf(view), labeled));
        },
        onDestination(to) {
          depth?.reportNow();
          goWithin(depthAddressOf({ to }));
        },
      })
    : undefined;

  const hideAll = (selector: string, hidden: boolean) => {
    for (const part of dialog.querySelectorAll<HTMLElement>(selector))
      part.hidden = hidden;
  };
  // The panel is shared by the photograph and the 3D view, so each lets go
  // of it before the other takes it.
  function showView(name: ViewerView, view: View = {}) {
    showing = name;
    hideAll("[data-photo-only]", name !== "photograph");
    hideAll("[data-depth-only]", name !== "3d");
    hideAll("[data-side-only]", name !== "side");
    hideAll("[data-not-side]", name === "side");
    if (name === "side") side?.show();
    if (viewList) viewList.value = name;
    for (const button of viewButtons)
      button.setAttribute("aria-pressed", String(button.dataset.view === name));
    if (name === "3d") {
      labels.leave();
      depth?.show(view);
      return;
    }
    depth?.hide();
    if (name === "photograph") {
      labels.showView(view);
      loadIfShown();
    } else labels.leave();
  }
  const addressOf = (name: ViewerView, view: View) =>
    name === "3d"
      ? depthAddressOf(view)
      : name === "side"
        ? sideAddressOf(view)
        : photoAddressOf(view);

  const labelsButton = dialog.querySelector<HTMLButtonElement>(
    "[data-labels-toggle]",
  );
  function showLabels(on: boolean) {
    labeled = on;
    labelsButton?.setAttribute("aria-pressed", String(on));
    labels.show(on);
    depth?.showLabels(on);
  }

  function open() {
    openFullScreen(dialog);
    zoom.start();
    // Focus the viewer itself, so its keys work at once. Its first button,
    // Zoom out, loses focus to the page once it's disabled.
    dialog.focus();
  }

  dialog.addEventListener("close", () => {
    // Browsers report closing a moment late, when it may be open again.
    if (dialog.open) return;
    zoom.stop();
    depth?.hide();
    labels.leave();
    showLabels(false);
    showStars(starsAtOpen);
    if (opensViewer(location.hash)) leaveViewerSteps(opensViewer);
  });

  const openFrom = (
    opener: HTMLAnchorElement,
    name: ViewerView,
    view: View = {},
    labeled = false,
  ) =>
    opener.addEventListener("click", (event) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      open();
      showLabels(labeled);
      showView(name, view);
      addViewerStep(withLabels(addressOf(name, view), labeled));
    });
  openFrom(link, "photograph");
  const labelsOpener =
    document.querySelector<HTMLElement>("[data-labels-open]");
  if (labelsOpener) {
    labelsOpener.hidden = false;
    const opener = labelsOpener.querySelector("a")!;
    openFrom(opener, "photograph", viewIn(opener.hash), labelsIn(opener.hash));
  }
  for (const textLink of document.querySelectorAll<HTMLAnchorElement>(
    "a[data-photograph-link]",
  )) {
    textLink.href = textLink.dataset.photographLink!;
    const name = viewerViewIn(textLink.hash, has) ?? "photograph";
    openFrom(textLink, name, viewIn(textLink.hash), labelsIn(textLink.hash));
  }
  const depthOpener = document.querySelector<HTMLElement>("[data-depth-open]");
  if (depthOpener && has3d) {
    depthOpener.hidden = false;
    openFrom(depthOpener.querySelector("a")!, "3d");
  }
  const sideOpener = document.querySelector<HTMLElement>("[data-side-open]");
  if (sideOpener && has.side) {
    sideOpener.hidden = false;
    openFrom(sideOpener.querySelector("a")!, "side");
  }
  const tripOpener = document.querySelector<HTMLElement>("[data-trip-open]");
  const hasTrip =
    has3d &&
    JSON.parse(dialog.dataset.depth ?? "{}").sky !== undefined &&
    offersTrip();
  if (tripOpener && hasTrip) {
    tripOpener.hidden = false;
    openFrom(tripOpener.querySelector("a")!, "3d", { sky: 0 });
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
    const wanted = viewerViewIn(hash, has);
    if (wanted && !dialog.open) open();
    if (!wanted && dialog.open) dialog.close();
    if (wanted) {
      showLabels(labelsIn(hash));
      showView(wanted, viewIn(hash));
    }
  };
  window.addEventListener("popstate", followAddress, { signal: leavingPage });
  window.addEventListener("hashchange", followAddress, { signal: leavingPage });
  // Goes to another of the viewer's addresses while it's open, such as a trip
  // to another object. It adds a step, so Back returns to the last one, and
  // keeps the labels as they are.
  function goWithin(address: string) {
    addViewerStep(withLabels(address, labeled));
    showView(viewerViewIn(address, has)!, viewIn(address));
  }
  dialog.addEventListener(
    "click",
    (event) => {
      const target = event.target as Element;
      const viewLink = target.closest<HTMLAnchorElement>("a[href^='#']");
      if (!viewLink || !opensViewer(viewLink.hash)) return;
      // A link opened in a new tab keeps the labels too.
      if (!isPlainClick(event)) {
        viewLink.hash = withLabels(viewLink.hash, labeled);
        return;
      }
      event.preventDefault();
      // The address only follows the reader once they stop moving, so it's
      // brought up to date first, for the link and for Back.
      depth?.reportNow();
      const { star } = viewIn(viewLink.hash);
      if (viewLink.dataset.companion === undefined || !star)
        return goWithin(viewLink.hash);
      goWithin(
        showing === "3d"
          ? addressForStar("3d", viewIn(location.hash), star)
          : addressForStar("photograph", labels.view(), star),
      );
      // The link is gone once the panel describes the companion, so the
      // viewer's keys need the focus.
      dialog.focus();
    },
    { signal: leavingPage },
  );
  followAddress();

  part("close").addEventListener("click", () => dialog.close());
  // A chosen star or object, and a group a link showed, stay when switching
  // views. The side view shows neither, but its address keeps them for when
  // the reader goes back.
  function choose(name: ViewerView) {
    if (name === showing) return;
    depth?.reportNow();
    const { group, star, object } =
      showing === "photograph" ? labels.view() : viewIn(location.hash);
    const kept = { group, star, object };
    showView(name, kept);
    replaceAddress(withLabels(addressOf(name, kept), labeled));
  }
  viewList?.addEventListener("change", () =>
    choose(viewList.value as ViewerView),
  );
  for (const button of viewButtons) {
    button.addEventListener("click", () =>
      choose(button.dataset.view as ViewerView),
    );
  }
  starsButton?.addEventListener("click", () =>
    showStars(starsButton.getAttribute("aria-pressed") !== "true"),
  );
  labelsButton?.addEventListener("click", () => {
    showLabels(!labeled);
    replaceAddress(withLabels(location.hash, labeled));
  });
  dialog.addEventListener("keydown", (event) => {
    // The side view and the 3D view have keys of their own, and in the 3D
    // view Escape deselects too.
    if (event.key === "?") {
      controlsCard.togglePopover();
      event.preventDefault();
      return;
    }
    if (showing === "side") {
      if (side?.pressKey(event.key)) event.preventDefault();
      return;
    }
    if (showing === "3d") return;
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
