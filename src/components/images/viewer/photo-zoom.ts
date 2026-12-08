/** Zooms and moves the photograph, and keeps the zoom buttons and level up to date. */

// How far past its actual size the photograph can be zoomed.
const MOST_ZOOM = 2;
// How much one press of a zoom button or key zooms.
const STEP = 1.5;

export interface Point {
  x: number;
  y: number;
}

/** The photograph is drawn at `scale` CSS pixels per file pixel, its top left at (x, y). */
export interface Placement extends Point {
  scale: number;
}

export interface ZoomParts {
  stage: HTMLElement;
  photo: HTMLImageElement;
  level: HTMLElement;
  zoomInButton: HTMLButtonElement;
  zoomOutButton: HTMLButtonElement;
  /** Switches between the whole photograph and a closer look. */
  switchButton: HTMLButtonElement;
}

export interface Photograph {
  width: number;
  height: number;
  /** The photograph as the page shows it. */
  shown: HTMLImageElement | null;
}

export function photoZoom(parts: ZoomParts, photograph: Photograph) {
  const { stage, photo, level, zoomInButton, zoomOutButton, switchButton } =
    parts;
  const { width, height, shown } = photograph;
  photo.style.width = `${width}px`;
  photo.style.height = `${height}px`;

  let scale = 1;
  let x = 0;
  let y = 0;

  const stageSize = () => ({ w: stage.clientWidth, h: stage.clientHeight });
  // One pixel of the file to one pixel of the screen.
  const actual = () => 1 / window.devicePixelRatio;
  // The whole photograph, no larger than its actual size unless the page
  // already shows it larger, so opening the viewer never shrinks it.
  const fit = () => {
    const { w, h } = stageSize();
    const onPage = shown ? shown.getBoundingClientRect().width / width : 0;
    return Math.min(w / width, h / height, Math.max(actual(), onPage));
  };
  const most = () => Math.max(fit(), actual() * MOST_ZOOM);
  const clamp = (next: number) => Math.min(most(), Math.max(fit(), next));
  const atFit = () => scale <= fit() * 1.001;

  // Center the photograph along a side where it's smaller than the stage, and
  // leave no gap at the edges where it's larger.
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
    zoomOutButton.disabled = atFit();
    zoomInButton.disabled = scale >= most() * 0.999;
    switchButton.textContent = atFit() ? "Actual size" : "Fit";
    stage.toggleAttribute("data-zoomed", !atFit());
  }

  // Ease a jump, such as a double-click, instead of snapping to it.
  function glide() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    photo.style.transition = "transform 200ms ease-out";
    photo.addEventListener(
      "transitionend",
      () => (photo.style.transition = ""),
      { once: true },
    );
  }

  function place(next: Placement, gliding = false) {
    ({ scale, x, y } = next);
    if (gliding) glide();
    draw();
  }

  /** Zooms to `next`, keeping the point of the photograph under `at` where it is. */
  function zoomTo(next: number, at?: Point, gliding = false) {
    const { w, h } = stageSize();
    const point = at ?? { x: w / 2, y: h / 2 };
    const clamped = clamp(next);
    place(
      {
        scale: clamped,
        x: point.x - ((point.x - x) * clamped) / scale,
        y: point.y - ((point.y - y) * clamped) / scale,
      },
      gliding,
    );
  }

  function switchZoom(at?: Point) {
    if (!atFit()) return zoomTo(fit(), at, true);
    // A photograph that already fits at nearly its actual size zooms in further.
    zoomTo(actual() > fit() * 1.5 ? actual() : most(), at, true);
  }

  const zoomIn = () => zoomTo(scale * STEP, undefined, true);
  const zoomOut = () => zoomTo(scale / STEP, undefined, true);
  zoomInButton.addEventListener("click", zoomIn);
  zoomOutButton.addEventListener("click", zoomOut);
  switchButton.addEventListener("click", () => switchZoom());

  // When the stage changes size, a photograph shown whole stays whole;
  // otherwise it keeps its zoom, as far as the new size allows.
  const resizes = new ResizeObserver(() => {
    const wasWhole = !stage.hasAttribute("data-zoomed");
    scale = wasWhole ? fit() : clamp(scale);
    draw();
  });

  return {
    get placement(): Placement {
      return { scale, x, y };
    },
    fit,
    actual,
    clamp,
    place,
    moveBy: (dx: number, dy: number) =>
      place({ scale, x: x + dx, y: y + dy }, true),
    zoomTo,
    zoomIn,
    zoomOut,
    switchZoom,
    /** Shows the whole photograph, and keeps it fitted to the stage until `stop`. */
    start() {
      scale = fit();
      draw();
      resizes.observe(stage);
    },
    stop() {
      resizes.disconnect();
    },
  };
}

export type PhotoZoom = ReturnType<typeof photoZoom>;
