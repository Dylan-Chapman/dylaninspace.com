/** Zooms and moves the photograph, and keeps the zoom buttons and level up to date. */
import {
  clampScale,
  isClosest,
  isWhole,
  keptInView,
  scaleAfterResize,
  switchedScale,
  zoomedAround,
  zoomLimits,
  type Placement,
  type Point,
} from "./photo-placement";
import { journeyMs, lookAt, type Seen } from "./photo-journey";
import { eased } from "../shared/eased";
import { journeyBetween, type Look } from "../shared/journey";

// How much one press of a zoom button or key zooms.
const STEP = 1.5;
// The most of a journey one frame covers, so it pauses when the browser is busy
// rather than skipping ahead.
const LONGEST_FRAME_MS = 34;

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
  const heading: ((scale: number) => void)[] = [];
  // The animation frame a journey waits for, while the photograph travels.
  let traveling: number | undefined;
  const arrivals: (() => void)[] = [];
  // What the photograph has traveled to, which stays in the middle as the
  // stage changes size, until the reader moves the photograph.
  let lookingAt: Look | undefined;

  const stageSize = () => ({
    width: stage.clientWidth,
    height: stage.clientHeight,
  });
  const limits = () =>
    zoomLimits(
      photograph,
      stageSize(),
      window.devicePixelRatio,
      shown ? shown.getBoundingClientRect().width / photograph.width : 0,
    );

  function draw() {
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

  function stopTraveling() {
    if (traveling !== undefined) cancelAnimationFrame(traveling);
    traveling = undefined;
    lookingAt = undefined;
    for (const arrived of arrivals.splice(0)) arrived();
  }

  function place(next: Placement, gliding = false) {
    stopTraveling();
    placement = keptInView(next, photograph, stageSize());
    if (gliding) glide();
    draw();
  }

  /** Zooms to `scale`, keeping the point under `at`, or the stage's middle, where it is. */
  function zoomTo(scale: number, at?: Point, gliding = false) {
    const { width, height } = stageSize();
    const point = at ?? { x: width / 2, y: height / 2 };
    place(zoomedAround(placement, clampScale(scale, limits()), point), gliding);
  }

  function placementOf({ x, y, scale }: Look): Placement {
    const { width, height } = stageSize();
    return { scale, x: width / 2 - x * scale, y: height / 2 - y * scale };
  }

  function lookOf({ x, y, scale }: Placement): Look {
    const { width, height } = stageSize();
    return {
      x: (width / 2 - x) / scale,
      y: (height / 2 - y) / scale,
      scale,
    };
  }

  /**
   * Travels to a closer look, or with none to the whole photograph, unless
   * the reader moves or zooms it on the way.
   */
  function travelTo(look?: Look) {
    stopTraveling();
    for (const element of moved) element.style.transition = "";
    const wanted = look ?? {
      x: photograph.width / 2,
      y: photograph.height / 2,
      scale: limits().fit,
    };
    for (const listener of heading) listener(wanted.scale);
    // The edges only limit where the journey ends. Held to them on the way,
    // the photograph would zoom first and then rush sideways to catch up.
    const to = lookOf(keptInView(placementOf(wanted), photograph, stageSize()));
    const { length, at } = journeyBetween(
      lookOf(placement),
      to,
      stage.clientWidth,
    );
    const duration = journeyMs(length);
    // The stage can change size on the way, as the panel opens beside it.
    const arrive = () => {
      place(placementOf(look ?? { ...wanted, scale: limits().fit }));
      lookingAt = look;
    };
    if (
      !duration ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return arrive();
    let last: number | undefined;
    let gone = 0;
    const step = (now: number) => {
      gone += Math.min(now - (last ?? now), LONGEST_FRAME_MS);
      last = now;
      if (gone >= duration) return arrive();
      placement = placementOf(at(eased(gone / duration)));
      draw();
      traveling = requestAnimationFrame(step);
    };
    traveling = requestAnimationFrame(step);
  }

  const switchZoom = (at?: Point) =>
    zoomTo(switchedScale(placement.scale, limits()), at, true);
  const zoomIn = () => zoomTo(placement.scale * STEP, undefined, true);
  const zoomOut = () => zoomTo(placement.scale / STEP, undefined, true);
  zoomInButton.addEventListener("click", zoomIn);
  zoomOutButton.addEventListener("click", zoomOut);
  switchButton.addEventListener("click", () => switchZoom());

  function fitToStage() {
    if (traveling !== undefined) return;
    const whole = !stage.hasAttribute("data-zoomed");
    const scale = scaleAfterResize(
      { scale: placement.scale, whole },
      stageSize(),
      limits(),
    );
    if (scale === undefined) return;
    const look = whole ? undefined : lookingAt;
    place(look ? placementOf({ ...look, scale }) : { ...placement, scale });
    lookingAt = look;
  }
  const resizes = new ResizeObserver(fitToStage);

  return {
    get placement() {
      return placement;
    },
    limits,
    /** How to look at things in the photograph on the stage as it is now. */
    lookAt: (seen: Seen[]) => lookAt(seen, limits(), stageSize()),
    clamp: (scale: number) => clampScale(scale, limits()),
    place,
    moveBy: (dx: number, dy: number) =>
      place({ ...placement, x: placement.x + dx, y: placement.y + dy }, true),
    zoomTo,
    zoomIn,
    zoomOut,
    switchZoom,
    travelTo,
    stopTraveling,
    /** Leaves the photograph where it is, on the way somewhere or there already, moving it only to bring it back inside its edges. */
    stay() {
      if (traveling === undefined) lookingAt = undefined;
      else place(placement, true);
    },
    /** Resolves once the photograph isn't traveling. */
    arrived: () =>
      traveling === undefined
        ? Promise.resolve()
        : new Promise<void>((resolve) => arrivals.push(resolve)),
    /** Calls `listener` with a scale the photograph is about to travel to. */
    whenHeadingTo(listener: (scale: number) => void) {
      heading.push(listener);
    },
    /** Calls `listener` with the new scale whenever the photograph is zoomed. */
    whenScaled(listener: (scale: number) => void) {
      scaled.push(listener);
    },
    /** Shows the whole photograph, and keeps it fitted to the stage until `stop`. */
    start() {
      // The viewer was closed, so anything measured at the last scale is out of date.
      drawnScale = NaN;
      stage.removeAttribute("data-zoomed");
      fitToStage();
      resizes.observe(stage);
    },
    stop() {
      stopTraveling();
      resizes.disconnect();
    },
  };
}

export type PhotoZoom = ReturnType<typeof photoZoom>;
