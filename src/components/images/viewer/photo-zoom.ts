/** Zooms and moves the photograph, and keeps the zoom buttons and level up to date. */
import {
  clampScale,
  isClosest,
  isWhole,
  keptInView,
  switchedScale,
  zoomedAround,
  zoomLimits,
  type Placement,
  type Point,
} from "./photo-placement";

// How much one press of a zoom button or key zooms.
const STEP = 1.5;

export interface ZoomParts {
  stage: HTMLElement;
  photo: HTMLImageElement;
  level: HTMLElement;
  zoomInButton: HTMLButtonElement;
  zoomOutButton: HTMLButtonElement;
  /** Switches between the whole photograph and a closer look. */
  switchButton: HTMLButtonElement;
  /** The labels and other marks over the photograph, which move and zoom with it. */
  marks?: HTMLElement | null;
}

export interface Photograph {
  width: number;
  height: number;
  /** The photograph as the page shows it. */
  shown: HTMLImageElement | null;
}

export function photoZoom(parts: ZoomParts, photograph: Photograph) {
  const {
    stage,
    photo,
    level,
    zoomInButton,
    zoomOutButton,
    switchButton,
    marks,
  } = parts;
  const moved = marks ? [photo, marks] : [photo];
  const { shown } = photograph;
  photo.style.width = `${photograph.width}px`;
  photo.style.height = `${photograph.height}px`;

  let placement: Placement = { scale: 1, x: 0, y: 0 };
  let drawnScale = NaN;
  const scaled: ((scale: number) => void)[] = [];

  const stageSize = () => ({
    width: stage.clientWidth,
    height: stage.clientHeight,
  });
  // While another view shows, the stage is hidden and has no size to fit.
  const isHidden = () => !stage.clientWidth || !stage.clientHeight;
  const limits = () =>
    zoomLimits(
      photograph,
      stageSize(),
      window.devicePixelRatio,
      shown ? shown.getBoundingClientRect().width / photograph.width : 0,
    );

  function draw() {
    placement = keptInView(placement, photograph, stageSize());
    const { scale, x, y } = placement;
    const now = limits();
    const whole = isWhole(scale, now);
    for (const element of moved)
      element.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    marks?.style.setProperty("--zoom", String(scale));
    if (scale !== drawnScale) {
      drawnScale = scale;
      for (const listener of scaled) listener(scale);
    }
    level.textContent = `${Math.round((scale / now.actual) * 100)}%`;
    zoomOutButton.disabled = whole;
    zoomInButton.disabled = isClosest(scale, now);
    switchButton.textContent = whole ? "Actual size" : "Fit";
    stage.toggleAttribute("data-zoomed", !whole);
  }

  // Ease a jump, such as a double-click, instead of snapping to it.
  function glide() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const element of moved) {
      element.style.transition =
        "transform 200ms ease-out, --zoom 200ms ease-out";
      element.addEventListener(
        "transitionend",
        () => (element.style.transition = ""),
        { once: true },
      );
    }
  }

  function place(next: Placement, gliding = false) {
    placement = next;
    if (gliding) glide();
    draw();
  }

  /** Zooms to `scale`, keeping the point under `at`, or the stage's middle, where it is. */
  function zoomTo(scale: number, at?: Point, gliding = false) {
    const { width, height } = stageSize();
    const point = at ?? { x: width / 2, y: height / 2 };
    place(zoomedAround(placement, clampScale(scale, limits()), point), gliding);
  }

  const switchZoom = (at?: Point) =>
    zoomTo(switchedScale(placement.scale, limits()), at, true);
  const zoomIn = () => zoomTo(placement.scale * STEP, undefined, true);
  const zoomOut = () => zoomTo(placement.scale / STEP, undefined, true);
  zoomInButton.addEventListener("click", zoomIn);
  zoomOutButton.addEventListener("click", zoomOut);
  switchButton.addEventListener("click", () => switchZoom());

  // When the stage changes size, a photograph shown whole stays whole;
  // otherwise it keeps its zoom, as far as the new size allows.
  const resizes = new ResizeObserver(() => {
    if (isHidden()) return;
    const wasWhole = !stage.hasAttribute("data-zoomed");
    const now = limits();
    const scale = wasWhole ? now.fit : clampScale(placement.scale, now);
    place({ ...placement, scale });
  });

  return {
    get placement() {
      return placement;
    },
    limits,
    clamp: (scale: number) => clampScale(scale, limits()),
    place,
    moveBy: (dx: number, dy: number) =>
      place({ ...placement, x: placement.x + dx, y: placement.y + dy }, true),
    zoomTo,
    zoomIn,
    zoomOut,
    switchZoom,
    /** Calls `listener` with the new scale whenever the photograph is zoomed. */
    whenScaled(listener: (scale: number) => void) {
      scaled.push(listener);
    },
    /** Shows the whole photograph, and keeps it fitted to the stage until `stop`. */
    start() {
      // The viewer was closed, so anything measured at the last scale is out of date.
      drawnScale = NaN;
      // A hidden stage is fitted once it shows, when its size changes.
      stage.removeAttribute("data-zoomed");
      if (!isHidden()) place({ ...placement, scale: limits().fit });
      resizes.observe(stage);
    },
    stop() {
      resizes.disconnect();
    },
  };
}

export type PhotoZoom = ReturnType<typeof photoZoom>;
