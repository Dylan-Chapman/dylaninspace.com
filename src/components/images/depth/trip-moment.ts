/** One moment of the trip as its canvas draws it: where the first panel's sky goes on the stage, how strongly each part shows, and what's highlighted. */
import { POINTER_REACH } from "@/utils/sky/chart-style";
import type { Point } from "@/utils/sky/chart";
import type { TripSky } from "@/utils/sky/trip-sky";
import type { finderHills } from "../finder-chart/hills";
import { faintestAt, strengths, towardCloseUp } from "./trip-fades";
import type { TripStyles } from "./trip-styles";
import type { StageOnCanvas } from "./stage-on-canvas";
import type { TripFrame } from "./trip-view";

/** The trip's sky as the browser fetches it, with the first panel's hills. */
export type SkyData = TripSky & { hills: ReturnType<typeof finderHills> };

export type TripMoment = ReturnType<typeof tripMoment>;

// The largest a pattern's name is drawn, in CSS pixels: chosen by eye, so
// names on a large screen stop growing with the sky well before they loom.
const LARGEST_NAME = 28;
// The widest the close-up is drawn on the page, in CSS pixels.
const WIDEST_CLOSE_UP = 512;

/**
 * The trip at `frame` on `stage`, drawn with `context`, highlighting the
 * name, star or lines with the key `highlighted`.
 */
export function tripMoment(
  context: CanvasRenderingContext2D,
  styles: TripStyles,
  sky: SkyData,
  frame: TripFrame,
  stage: StageOnCanvas,
  highlighted?: string,
) {
  const { canvas } = context;
  const ratio = canvas.width / canvas.clientWidth;
  const { clientWidth: width, clientHeight: height } = stage;
  // The canvas reaches past the stage on every side, under the viewer's bars
  // and panel, so everything drawn on the stage moves by the stage's place.
  const onCanvas = ([x, y]: Point): Point => [
    (x + stage.left) * ratio,
    (y + stage.top) * ratio,
  ];
  const canvasEdges = {
    left: -stage.left,
    top: -stage.top,
    right: canvas.clientWidth - stage.left,
    bottom: canvas.clientHeight - stage.top,
  };
  // CSS pixels to one of the panel's units as the trip starts. Widths and
  // stars keep this size as the sky grows, as names do up to a limit.
  const startScale = frame.scale / frame.zoom;
  // The stage takes in the close-up's area across its shorter side.
  const closeUpZoom = Math.min(width, height) / (sky.closeUpSize * startScale);
  const nearCloseUp = towardCloseUp(frame.zoom, closeUpZoom);
  const shows = strengths(frame.zoom, nearCloseUp, frame.photoSize);
  const middle: Point = [width / 2, height / 2];
  const onStage = (x: number, y: number): Point => {
    const [sx, sy] = frame.onStage(x, y);
    return [sx + middle[0], sy + middle[1]];
  };
  const photograph = frame.corners.map(([x, y]): Point => [
    x + middle[0],
    y + middle[1],
  ]);
  const tracePhotograph = () =>
    photograph.forEach(([x, y], i) => context[i ? "lineTo" : "moveTo"](x, y));
  const onScreen = () =>
    context.setTransform(ratio, 0, 0, ratio, ...onCanvas([0, 0]));

  return {
    context,
    styles,
    sky,
    frame,
    shows,
    startScale,
    textScale: Math.min(startScale, LARGEST_NAME / sky.drawn.nameSize),
    /** CSS pixels to one of the close-up's units, when it fills the stage's shorter side, as large as the page draws it at most. */
    closeUpTextScale:
      Math.min(width, height, WIDEST_CLOSE_UP) / sky.panel.height,
    faintest: faintestAt(nearCloseUp, sky.drawn.faintest),
    /** How far past a star or line the pointer finds it, in CSS pixels, or nothing once the sky has faded into the 3D view. */
    reach: shows.sky > 0 ? POINTER_REACH * startScale : undefined,
    isHighlighted: (pair?: string) =>
      pair !== undefined && pair === highlighted,
    /** The photograph's corners on the stage. */
    photograph,
    onStage,
    /** Where a point on the stage is on the canvas, in the canvas's own pixels. */
    onCanvas,
    /** The canvas's edges, on the stage. */
    canvasEdges,
    /** Draws in CSS pixels from the stage's top left corner. */
    onScreen,
    /** Draws in the panel's units, turned and zoomed as the trip is. */
    onSky() {
      const [ox, oy] = onStage(0, 0);
      const [ax, ay] = onStage(1, 0);
      const [bx, by] = onStage(0, 1);
      context.setTransform(
        ratio * (ax - ox),
        ratio * (ay - oy),
        ratio * (bx - ox),
        ratio * (by - oy),
        ...onCanvas([ox, oy]),
      );
    },
    photographPath() {
      onScreen();
      context.beginPath();
      tracePhotograph();
      context.closePath();
    },
    /** Clips what's drawn after this to the part of the canvas outside the photograph's frame. */
    outsidePhotograph() {
      onScreen();
      context.beginPath();
      const { left, top, right, bottom } = canvasEdges;
      context.rect(left, top, right - left, bottom - top);
      tracePhotograph();
      context.closePath();
      context.clip("evenodd");
    },
  };
}
