/** Where the 3D view's stage is on its canvases, which reach past the stage under the viewer's see-through bars and panel. */
import type { StageSize } from "./projection";

/** The stage's size, and its place on the canvases, in CSS pixels from their top left corner. */
export interface StageOnCanvas extends StageSize {
  left: number;
  top: number;
}

type CanvasSize = Pick<
  HTMLCanvasElement,
  "clientWidth" | "clientHeight" | "width" | "height"
>;

/** Sizes a canvas's pixels to match the screen's, `ratio` to each CSS pixel. */
export function fitCanvas(canvas: CanvasSize, ratio: number) {
  const width = Math.round(canvas.clientWidth * ratio);
  const height = Math.round(canvas.clientHeight * ratio);
  // Setting a canvas's size clears it, even when the size doesn't change.
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
}

/**
 * A matrix that moves what WebGL draws for the stage onto the stage's place
 * on a larger canvas, so the view there looks as it would on a canvas the
 * stage's size, and the rest of the canvas shows what's just past the stage.
 * It's stored column by column, as WebGL stores matrices.
 */
export function placedOnCanvas(
  stage: Pick<StageOnCanvas, "left" | "top" | "clientWidth" | "clientHeight">,
  canvasWidth: number,
  canvasHeight: number,
) {
  const { left, top, clientWidth: width, clientHeight: height } = stage;
  const across = width / canvasWidth;
  const down = height / canvasHeight;
  const middleX = ((left + width / 2) / canvasWidth) * 2 - 1;
  const middleY = 1 - ((top + height / 2) / canvasHeight) * 2;
  // prettier-ignore
  return [
    across, 0, 0, 0,
    0, down, 0, 0,
    0, 0, 1, 0,
    middleX, middleY, 0, 1,
  ];
}

/**
 * Stretches `canvases`, already on `stage`, to cover all of `viewer`, and
 * measures the stage, which everything that places stars, names and the
 * photograph uses in place of the canvases' own size. `measure` measures
 * again into the same object, so everything holding it sees the new size.
 */
export function stageOnCanvas(
  stage: HTMLElement,
  viewer: HTMLElement,
  canvases: HTMLCanvasElement[],
) {
  const measured: StageOnCanvas = {
    left: 0,
    top: 0,
    clientWidth: 0,
    clientHeight: 0,
    width: 0,
    height: 0,
  };
  function measure() {
    const ratio = window.devicePixelRatio;
    const box = stage.getBoundingClientRect();
    const outer = viewer.getBoundingClientRect();
    // The stage's own pixels, which differ from the page's on a zoomed-in page.
    const shrunk = stage.clientWidth / box.width || 1;
    Object.assign(measured, {
      left: (box.left - outer.left) * shrunk,
      top: (box.top - outer.top) * shrunk,
      clientWidth: stage.clientWidth,
      clientHeight: stage.clientHeight,
      width: Math.round(stage.clientWidth * ratio),
      height: Math.round(stage.clientHeight * ratio),
    });
    for (const canvas of canvases) {
      Object.assign(canvas.style, {
        left: `${-measured.left}px`,
        top: `${-measured.top}px`,
        width: `${viewer.clientWidth}px`,
        height: `${viewer.clientHeight}px`,
      });
      fitCanvas(canvas, ratio);
    }
  }
  measure();
  return { measured, measure };
}
