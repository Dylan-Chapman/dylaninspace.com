/** The photograph's keys: arrows move it, + and − zoom, 0 shows it whole, 1 at actual size. */
import type { PhotoZoom } from "./photo-zoom";

// How far a press of an arrow key moves the photograph, as a share of the stage.
const PAN = 0.15;

/** Returns a function that does what a key asks, and says whether it was one of these keys. */
export function photoKeys(stage: HTMLElement, zoom: PhotoZoom) {
  const across = () => stage.clientWidth * PAN;
  const down = () => stage.clientHeight * PAN;
  const actions = new Map<string, () => void>([
    ["ArrowLeft", () => zoom.moveBy(across(), 0)],
    ["ArrowRight", () => zoom.moveBy(-across(), 0)],
    ["ArrowUp", () => zoom.moveBy(0, down())],
    ["ArrowDown", () => zoom.moveBy(0, -down())],
    ["+", zoom.zoomIn],
    ["=", zoom.zoomIn],
    ["-", zoom.zoomOut],
    ["_", zoom.zoomOut],
    ["0", () => zoom.zoomTo(zoom.limits().fit, undefined, true)],
    ["1", () => zoom.zoomTo(zoom.limits().actual, undefined, true)],
  ]);

  return (key: string) => {
    const action = actions.get(key);
    action?.();
    return action !== undefined;
  };
}
