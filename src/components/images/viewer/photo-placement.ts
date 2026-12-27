/** Where the photograph sits on the stage, and how far it can zoom. */

// How far past its actual size the photograph can be zoomed, far enough to
// look closely at a star a few pixels across.
const CLOSEST_ZOOM = 5;
// How far one press zooms a photograph that already fits at nearly its actual
// size.
const CLOSER_LOOK = 2;

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

/** The photograph is drawn at `scale` CSS pixels per file pixel, its top left at (x, y). */
export interface Placement extends Point {
  scale: number;
}

/** The scales the photograph can be shown at, in CSS pixels per file pixel. */
export interface ZoomLimits {
  /** One pixel of the file to one pixel of the screen. */
  actual: number;
  /** The whole photograph on the stage. */
  fit: number;
  /** The closest the photograph can zoom: five times its actual size, or the whole photograph if that's larger. */
  closest: number;
}

/**
 * How far the photograph can zoom on the stage.
 * Shown whole, it's no larger than its actual size unless the page already
 * shows it larger, at `onPage`, so opening the viewer never shrinks it.
 */
export function zoomLimits(
  photo: Size,
  stage: Size,
  pixelRatio: number,
  onPage = 0,
): ZoomLimits {
  const actual = 1 / pixelRatio;
  const fit = Math.min(
    stage.width / photo.width,
    stage.height / photo.height,
    Math.max(actual, onPage),
  );
  return { actual, fit, closest: Math.max(fit, actual * CLOSEST_ZOOM) };
}

export const clampScale = (scale: number, { fit, closest }: ZoomLimits) =>
  Math.min(closest, Math.max(fit, scale));

// Both allow for rounding, so a photograph zoomed back by steps still counts.
export const isWhole = (scale: number, { fit }: ZoomLimits) =>
  scale <= fit * 1.001;
export const isClosest = (scale: number, { closest }: ZoomLimits) =>
  scale >= closest * 0.999;

/**
 * The scale after the stage changes size: a photograph shown whole stays
 * whole, and otherwise it keeps its zoom, as far as the new size allows. It's
 * undefined while another view hides the stage, which then has no size to fit.
 */
export function scaleAfterResize(
  { scale, whole }: { scale: number; whole: boolean },
  stage: Size,
  limits: ZoomLimits,
) {
  if (!stage.width || !stage.height) return undefined;
  return whole ? limits.fit : clampScale(scale, limits);
}

/** The scale that switching the zoom goes to: the whole photograph, or a closer look at it. */
export function switchedScale(scale: number, limits: ZoomLimits) {
  if (!isWhole(scale, limits)) return limits.fit;
  // A photograph that already fits at nearly its actual size zooms in further.
  return limits.actual > limits.fit * 1.5
    ? limits.actual
    : Math.min(limits.closest, limits.actual * CLOSER_LOOK);
}

/** Zooms to `scale`, keeping the point of the photograph under `at` where it is. */
export function zoomedAround(
  { scale: from, x, y }: Placement,
  scale: number,
  at: Point,
): Placement {
  return {
    scale,
    x: at.x - ((at.x - x) * scale) / from,
    y: at.y - ((at.y - y) * scale) / from,
  };
}

/**
 * Centers the photograph along a side where it's smaller than the stage, and
 * leaves no gap at the edges where it's larger.
 */
export function keptInView(
  { scale, x, y }: Placement,
  photo: Size,
  stage: Size,
): Placement {
  const along = (
    position: number,
    photoLength: number,
    stageLength: number,
  ) => {
    const shown = photoLength * scale;
    return shown <= stageLength
      ? (stageLength - shown) / 2
      : Math.min(0, Math.max(stageLength - shown, position));
  };
  return {
    scale,
    x: along(x, photo.width, stage.width),
    y: along(y, photo.height, stage.height),
  };
}
