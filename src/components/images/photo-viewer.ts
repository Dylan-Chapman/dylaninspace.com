/**
 * Open an image's photograph in a viewer that fills the screen, where it can
 * be zoomed and moved around to look at it closely. Without this script the
 * photograph is a plain link to the full-size file, so it still opens.
 * Importing it is enough: it finds the viewer and its parts by their data-
 * attributes.
 *
 * While the viewer is open the page's address ends in #photograph, so a link
 * to it opens the viewer and the browser's back button closes it. For an
 * image with star data, the viewer can switch to the 3D view, whose code
 * loads the first time it's opened. The address then ends in #3d instead,
 * followed, once the reader has left Earth, by where they are: how many
 * light-years from Earth, and the right ascension and declination in degrees
 * of the middle of the view, such as #3d?ly=3270&ra=98.0123&dec=4.9061. A
 * chosen star adds its own right ascension and declination, such as
 * &star=98.11234,4.71556. The address is kept up to date whenever the reader
 * stops moving or chooses a star, so copying it shares the same view.
 */
import { navigate } from "astro:transitions/client";
import type { View } from "./depth-view";

// How far past its actual size the photograph can be zoomed.
const MOST_ZOOM = 2;
// How much one press of a zoom button or key zooms.
const STEP = 1.5;
// How far a press of an arrow key moves the photograph, as a share of the screen.
const PAN = 0.15;
// Taps closer together than this in time and distance count as a double tap.
const DOUBLE_TAP_MS = 300;
const DOUBLE_TAP_PX = 30;
// A press that moves further than this is a drag, not a click.
const CLICK_SLOP_PX = 6;

type Point = { x: number; y: number };

function setUp(
  link: HTMLAnchorElement,
  dialog: HTMLDialogElement,
  leavingPage: AbortSignal,
) {
  const stage = dialog.querySelector<HTMLElement>("[data-stage]")!;
  const photo = dialog.querySelector<HTMLImageElement>("[data-photo]")!;
  const level = dialog.querySelector<HTMLElement>("[data-zoom-level]")!;
  const zoomIn = dialog.querySelector<HTMLButtonElement>("[data-zoom-in]")!;
  const zoomOut = dialog.querySelector<HTMLButtonElement>("[data-zoom-out]")!;
  const toggle = dialog.querySelector<HTMLButtonElement>("[data-zoom-toggle]")!;
  const loading = dialog.querySelector<HTMLElement>("[data-loading]")!;
  const close = dialog.querySelector<HTMLButtonElement>("[data-close]")!;
  const depthButton = dialog.querySelector<HTMLButtonElement>(
    "[data-depth-toggle]",
  );
  // The 3D view is drawn with WebGL2. A browser without it gets no 3D button,
  // no link into the 3D view, and treats a 3D view's address as any other.
  const depthToggle = "WebGL2RenderingContext" in window ? depthButton : null;
  if (!depthToggle) depthButton?.remove();

  const fullSrc = link.href;
  const width = Number(link.dataset.width);
  const height = Number(link.dataset.height);
  photo.style.width = `${width}px`;
  photo.style.height = `${height}px`;
  // The photograph as the page shows it.
  const shown = link.querySelector("img");

  // The photograph is drawn at `scale` CSS pixels per pixel of the file, with
  // its top left corner at (x, y) on the stage.
  let scale = 1;
  let x = 0;
  let y = 0;
  let loaded = false;

  const stageSize = () => ({ w: stage.clientWidth, h: stage.clientHeight });
  // One pixel of the file to one pixel of the screen.
  const actual = () => 1 / window.devicePixelRatio;
  // The whole photograph on the stage. It isn't enlarged past its actual
  // size, unless the page already shows it larger, so that opening the viewer
  // never makes the photograph smaller than it was on the page.
  const fit = () => {
    const { w, h } = stageSize();
    const onPage = shown ? shown.getBoundingClientRect().width / width : 0;
    return Math.min(w / width, h / height, Math.max(actual(), onPage));
  };
  const most = () => Math.max(fit(), actual() * MOST_ZOOM);
  const atFit = () => scale <= fit() * 1.001;

  // Keep the photograph on the stage: centered along a side where it's
  // smaller than the stage, and with no gap at the edges where it's larger.
  function keepInView() {
    const { w, h } = stageSize();
    const shownW = width * scale;
    const shownH = height * scale;
    x = shownW <= w ? (w - shownW) / 2 : Math.min(0, Math.max(w - shownW, x));
    y = shownH <= h ? (h - shownH) / 2 : Math.min(0, Math.max(h - shownH, y));
  }

  function draw() {
    keepInView();
    photo.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    level.textContent = `${Math.round((scale / actual()) * 100)}%`;
    zoomOut.disabled = atFit();
    zoomIn.disabled = scale >= most() * 0.999;
    toggle.textContent = atFit() ? "Actual size" : "Fit";
    stage.toggleAttribute("data-zoomed", !atFit());
  }

  // Zoom to a new scale, keeping the point of the photograph under `at` (a
  // point on the stage) where it is.
  function zoomTo(next: number, at?: Point, animate = false) {
    const { w, h } = stageSize();
    const point = at ?? { x: w / 2, y: h / 2 };
    const clamped = Math.min(most(), Math.max(fit(), next));
    x = point.x - ((point.x - x) * clamped) / scale;
    y = point.y - ((point.y - y) * clamped) / scale;
    scale = clamped;
    if (animate) glide();
    draw();
  }

  // Ease a jump in zoom, such as a double-click, instead of snapping to it.
  function glide() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    photo.style.transition = "transform 200ms ease-out";
    photo.addEventListener(
      "transitionend",
      () => (photo.style.transition = ""),
      { once: true },
    );
  }

  function switchZoom(at?: Point) {
    if (!atFit()) return zoomTo(fit(), at, true);
    // A photograph that already fits at nearly its actual size zooms in further.
    const target = actual() > fit() * 1.5 ? actual() : most();
    zoomTo(target, at, true);
  }

  const stagePoint = (event: { clientX: number; clientY: number }) => {
    const box = stage.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };

  const loadingText = loading.textContent;
  // While the viewer is open, the page's address ends in this, such as
  // /images/rosette#photograph, so the address can be shared to open it.
  const address = `#${dialog.id}`;
  // With the 3D view open, it ends in #3d, followed by where the reader
  // is once they've left Earth and the star they've chosen, if any.
  const depthAddress = "#3d";
  const isDepthAddress = (hash: string) =>
    depthToggle !== null &&
    (hash === depthAddress || hash.startsWith(`${depthAddress}?`));
  const isViewerAddress = (hash: string) =>
    hash === address || isDepthAddress(hash);
  const depthAddressOf = ({ place, star }: View) => {
    const parts: string[] = [];
    if (place) {
      parts.push(
        `ly=${place.lightYears}&ra=${place.ra.toFixed(4)}&dec=${place.dec.toFixed(4)}`,
      );
    }
    // A star is given more precisely than the middle of the view, so it
    // still names one star among others close to it on the sky.
    if (star) parts.push(`star=${star.ra.toFixed(5)},${star.dec.toFixed(5)}`);
    return parts.length ? `${depthAddress}?${parts.join("&")}` : depthAddress;
  };
  // What a 3D view's address says to look at. A place counts only if it's
  // given in full; without one, the view is at Earth.
  const viewIn = (hash: string): View => {
    const values = new URLSearchParams(hash.slice(depthAddress.length + 1));
    const view: View = {};
    const [lightYears, ra, dec] = ["ly", "ra", "dec"].map((name) =>
      Number(values.get(name) ?? NaN),
    );
    if ([lightYears, ra, dec].every(Number.isFinite))
      view.place = { lightYears, ra, dec };
    const star = (values.get("star") ?? "").split(",").map(Number);
    if (star.length === 2 && star.every(Number.isFinite))
      view.star = { ra: star[0], dec: star[1] };
    return view;
  };

  let inDepth = false;
  let depthView:
    Promise<{ goTo(view: View): void; close(): void } | undefined> | undefined;
  let depthLoads = 0;

  // Shows or hides the 3D view. Shown, it opens on `view`, or glides there
  // if it's already open.
  function showDepth(on: boolean, view?: View) {
    if (on && inDepth && view) {
      depthView?.then((opened) => opened?.goTo(view));
      return;
    }
    if (!depthToggle || on === inDepth) return;
    inDepth = on;
    for (const part of dialog.querySelectorAll<HTMLElement>(
      "[data-photo-only]",
    ))
      part.hidden = on;
    for (const part of dialog.querySelectorAll<HTMLElement>(
      "[data-depth-only]",
    ))
      part.hidden = !on;
    depthToggle.setAttribute("aria-pressed", String(on));
    if (!on) {
      // A view still loading closes as soon as it's ready.
      depthView?.then((view) => view?.close());
      depthView = undefined;
      return;
    }
    const depthLoading = dialog.querySelector<HTMLElement>(
      "[data-depth-loading]",
    )!;
    depthLoading.textContent = "Loading the 3D view…";
    depthLoading.hidden = false;
    // Where the toolbar shows no hint, a hint over the stage stays until the
    // reader first presses on it.
    const hint = dialog.querySelector<HTMLElement>("[data-depth-hint]")!;
    hint.hidden = false;
    dialog
      .querySelector("[data-depth-stage]")!
      .addEventListener("pointerdown", () => (hint.hidden = true), {
        once: true,
      });
    // Turning the 3D view off and on again starts a new load; only the
    // latest one hides the loading line or reports an error.
    const load = ++depthLoads;
    depthView = import("./depth-view")
      .then(({ openDepthView }) =>
        openDepthView(
          {
            ...JSON.parse(dialog.dataset.depth!),
            photograph: fullSrc,
            width,
            height,
          },
          {
            stage: dialog.querySelector("[data-depth-stage]")!,
            slider: dialog.querySelector("[data-depth-slider]")!,
            scale: dialog.querySelector("[data-depth-scale]")!,
            distance: dialog.querySelector("[data-depth-distance]")!,
            marks: dialog.querySelector("[data-star-marks]")!,
            about: dialog.querySelector("[data-star-about]")!,
            range: dialog.querySelector("[data-star-range]")!,
          },
          view,
          // Changing the address in place adds no step to the history, so the
          // back button still closes the viewer rather than retracing the
          // reader's travels.
          (rested) => {
            if (inDepth && isDepthAddress(location.hash))
              history.replaceState(history.state, "", depthAddressOf(rested));
          },
        ),
      )
      .then((view) => {
        if (load === depthLoads) depthLoading.hidden = true;
        return view;
      })
      .catch((error) => {
        console.error(error);
        if (load === depthLoads) {
          depthLoading.textContent =
            error instanceof Error && error.name === "UnsupportedError"
              ? error.message
              : "The 3D view didn’t load.";
        }
        return undefined;
      });
  }

  function open() {
    if (!loaded) {
      // Show the photograph the page already loaded while the full-size file
      // downloads, then swap it in once it's ready to draw.
      photo.src = shown?.currentSrc || fullSrc;
      loading.textContent = loadingText;
      loading.hidden = false;
      const full = new Image();
      full.src = fullSrc;
      full
        .decode()
        .then(() => {
          photo.src = fullSrc;
          loading.hidden = true;
          loaded = true;
        })
        .catch(() => {
          loading.textContent = "The full-size photograph didn’t load.";
        });
    }
    // Keep the page behind the viewer from scrolling.
    document.documentElement.style.overflow = "hidden";
    if (viewport) viewport.content = `${usualViewport}, maximum-scale=1`;
    dialog.showModal();
    fitToScreen();
    whileOpen = new AbortController();
    for (const change of ["resize", "scroll"])
      visualViewport?.addEventListener(change, fitToScreen, {
        signal: whileOpen.signal,
      });
    scale = fit();
    draw();
    // Focus the viewer itself, so its keys work at once. Opening it focuses
    // its first button, Zoom out, which loses focus to the page as soon as
    // it's disabled for the whole photograph.
    dialog.focus();
    resizes.observe(stage);
  }

  // If the reader zoomed in on the page before opening the viewer, the page
  // goes back to its usual size, so the viewer looks the same however the
  // page was zoomed. Phone browsers do this when the page's zoom is limited
  // to its usual size, so the limit is set while the viewer is open and
  // lifted when it closes. Pinching inside the viewer doesn't zoom the page
  // either way.
  const viewport = document.querySelector<HTMLMetaElement>(
    'meta[name="viewport"]',
  );
  const usualViewport = viewport?.content ?? "";
  // Browsers that ignore the limit, such as one zoomed with a laptop's
  // trackpad, would leave the viewer filling the whole page, most of it off
  // screen. There it fills only the part of the page on screen instead, so
  // its controls stay within reach.
  let whileOpen: AbortController | undefined;
  const fitToScreen = () => {
    const screen = visualViewport;
    const zoomed = screen && screen.scale > 1;
    dialog.style.inset = zoomed
      ? `${screen.offsetTop}px auto auto ${screen.offsetLeft}px`
      : "";
    dialog.style.width = zoomed ? `${screen.width}px` : "";
    dialog.style.height = zoomed ? `${screen.height}px` : "";
  };

  // When the screen changes size, a photograph shown whole stays whole;
  // otherwise it stays at its zoom, as far as the new size allows.
  const resizes = new ResizeObserver(() => {
    const wasFit = stage.dataset.zoomed === undefined;
    scale = wasFit ? fit() : Math.min(most(), Math.max(fit(), scale));
    draw();
  });

  // Opening the viewer adds a step to the browser's history, so the back
  // button, or swiping back on a phone, closes it instead of leaving the
  // page. The step changes only the part of the address after the #, because
  // Astro's page transitions load the page again on any other step back.
  const openFrom = (opener: HTMLAnchorElement, depth: boolean) =>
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
      showDepth(depth);
      // Mark the step, so closing the viewer goes back over this step only,
      // and not over one the reader added by changing the address.
      navigate(depth ? depthAddress : address).then(() =>
        history.replaceState({ ...history.state, viewerStep: true }, ""),
      );
    });
  openFrom(link, false);
  // The 3D view's own link is shown only where it can work: with this
  // script, and for an image with star data.
  const depthOpener = document.querySelector<HTMLElement>("[data-depth-open]");
  if (depthOpener && depthToggle) {
    depthOpener.hidden = false;
    openFrom(depthOpener.querySelector("a")!, true);
  }

  // Open or close the viewer to match the address, after a step back or
  // forward through the history.
  const followAddress = () => {
    const wanted = isViewerAddress(location.hash);
    if (wanted && !dialog.open) open();
    if (!wanted && dialog.open) dialog.close();
    if (wanted) showDepth(isDepthAddress(location.hash), viewIn(location.hash));
  };
  window.addEventListener("popstate", followAddress, { signal: leavingPage });
  window.addEventListener("hashchange", followAddress, { signal: leavingPage });
  followAddress();

  dialog.addEventListener("close", () => {
    document.documentElement.style.overflow = "";
    resizes.disconnect();
    whileOpen?.abort();
    if (viewport) viewport.content = usualViewport;
    showDepth(false);
    if (!isViewerAddress(location.hash)) return;
    // Closed with Escape or the Close button. Go back over the viewer's step,
    // so the back button then leaves the page as usual. A page that was
    // opened straight into the viewer, or whose address the reader changed
    // while it was open, has no step of the viewer's to go back over, so it
    // only takes the # part off its address.
    if (history.state?.viewerStep) history.back();
    else history.replaceState(history.state, "", location.pathname);
  });
  close.addEventListener("click", () => dialog.close());
  zoomIn.addEventListener("click", () => zoomTo(scale * STEP, undefined, true));
  zoomOut.addEventListener("click", () =>
    zoomTo(scale / STEP, undefined, true),
  );
  toggle.addEventListener("click", () => switchZoom());
  // Switching to the 3D view and back replaces the viewer's step in the
  // history rather than adding another, so the back button still closes it.
  depthToggle?.addEventListener("click", () => {
    showDepth(!inDepth);
    history.replaceState(history.state, "", inDepth ? depthAddress : address);
  });

  dialog.addEventListener("keydown", (event) => {
    // The 3D view has keys of its own.
    if (inDepth) return;
    if (event.target instanceof HTMLButtonElement && event.key === "Enter")
      return;
    const { w, h } = stageSize();
    const moves: Record<string, Point> = {
      ArrowLeft: { x: w * PAN, y: 0 },
      ArrowRight: { x: -w * PAN, y: 0 },
      ArrowUp: { x: 0, y: h * PAN },
      ArrowDown: { x: 0, y: -h * PAN },
    };
    if (event.key in moves) {
      x += moves[event.key].x;
      y += moves[event.key].y;
      glide();
      draw();
    } else if (event.key === "+" || event.key === "=") {
      zoomTo(scale * STEP, undefined, true);
    } else if (event.key === "-" || event.key === "_") {
      zoomTo(scale / STEP, undefined, true);
    } else if (event.key === "0") {
      zoomTo(fit(), undefined, true);
    } else if (event.key === "1") {
      zoomTo(actual(), undefined, true);
    } else {
      return;
    }
    event.preventDefault();
  });

  stage.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      // Lines and pages of scrolling are turned into pixels. A pinch on a
      // trackpad arrives as a scroll with the Control key held, in much
      // smaller steps, so it's made more sensitive.
      const unit = [1, 16, stageSize().h][event.deltaMode];
      const sensitivity = event.ctrlKey ? 0.01 : 0.002;
      zoomTo(
        scale * Math.exp(-event.deltaY * unit * sensitivity),
        stagePoint(event),
      );
    },
    { passive: false },
  );

  // Dragging with one pointer moves the photograph; two pointers pinch to
  // zoom, and move it as they go.
  const pointers = new Map<number, Point>();
  let start: {
    scale: number;
    x: number;
    y: number;
    center: Point;
    spread: number;
  } | null = null;
  let travel = 0;
  let lastTap: { time: number; at: Point } | null = null;

  function beginGesture() {
    const points = [...pointers.values()];
    const center = {
      x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
      y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
    };
    const spread =
      points.length > 1
        ? Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
        : 0;
    start = { scale, x, y, center, spread };
  }

  stage.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    stage.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, stagePoint(event));
    if (pointers.size === 1) travel = 0;
    beginGesture();
  });

  stage.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId) || !start) return;
    const before = pointers.get(event.pointerId)!;
    const now = stagePoint(event);
    travel += Math.hypot(now.x - before.x, now.y - before.y);
    pointers.set(event.pointerId, now);

    const points = [...pointers.values()];
    const center = {
      x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
      y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
    };
    if (points.length > 1 && start.spread > 0) {
      const spread = Math.hypot(
        points[0].x - points[1].x,
        points[0].y - points[1].y,
      );
      const next = Math.min(
        most(),
        Math.max(fit(), (start.scale * spread) / start.spread),
      );
      // Keep the point of the photograph that was between the fingers there.
      const onPhotoX = (start.center.x - start.x) / start.scale;
      const onPhotoY = (start.center.y - start.y) / start.scale;
      scale = next;
      x = center.x - onPhotoX * scale;
      y = center.y - onPhotoY * scale;
    } else {
      x = start.x + (center.x - start.center.x);
      y = start.y + (center.y - start.center.y);
    }
    draw();
  });

  function endPointer(event: PointerEvent) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    if (pointers.size > 0) {
      // One finger lifted from a pinch: carry on dragging with the other.
      beginGesture();
      return;
    }
    start = null;
    if (event.type === "pointercancel" || travel > CLICK_SLOP_PX) return;

    const at = stagePoint(event);
    const box = photo.getBoundingClientRect();
    const onPhoto =
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;

    if (event.pointerType !== "mouse") {
      const now = performance.now();
      const isDouble =
        lastTap &&
        now - lastTap.time < DOUBLE_TAP_MS &&
        Math.hypot(at.x - lastTap.at.x, at.y - lastTap.at.y) < DOUBLE_TAP_PX;
      lastTap = isDouble ? null : { time: now, at };
      if (isDouble) return switchZoom(at);
    }
    // A click or tap beside the photograph, on the empty stage, closes it.
    if (!onPhoto) dialog.close();
  }
  stage.addEventListener("pointerup", endPointer);
  stage.addEventListener("pointercancel", endPointer);

  stage.addEventListener("dblclick", (event) => switchZoom(stagePoint(event)));
}

// Astro sends this after the first load and after each page transition, which
// brings in a new page with its own viewer.
document.addEventListener("astro:page-load", () => {
  // Stop listening to the browser's history once another page replaces this one.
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
