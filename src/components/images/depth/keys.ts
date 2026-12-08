/**
 * The 3D view's keys: + and − travel, the arrow keys move sideways, Home and
 * End go to either end of the way, N and Shift+N choose the next or previous
 * star, and Escape deselects a chosen star before it closes the viewer.
 */
import type { Motion } from "./motion";
import type { Projection } from "./projection";
import type { Travel } from "./travel";

// How far one press of a key travels, in the steps scrolling travels by, and
// how far it moves the photograph across the stage, as a share of the stage.
const KEY_ZOOM = 0.1;
const KEY_PAN = 0.1;

export function viewKeys(
  dialog: HTMLElement | null,
  slider: HTMLInputElement,
  canvas: HTMLCanvasElement,
  {
    motion,
    travel,
    projection,
    chosen,
    choose,
    nextStar,
    signal,
  }: {
    motion: Motion;
    travel: Travel;
    projection: Projection;
    chosen: () => number;
    choose: (star: number) => void;
    nextStar: (step: 1 | -1) => number;
    signal: AbortSignal;
  },
) {
  const { wanted } = motion;
  dialog?.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && chosen() >= 0) {
        choose(-1);
        event.preventDefault();
        return;
      }
      const travelBy: Record<string, number> = {
        "+": 1,
        "=": 1,
        PageUp: 1,
        "-": -1,
        _: -1,
        PageDown: -1,
      };
      // On the slider, the arrow keys travel by the same step as + and -,
      // instead of the slider's own step, which barely moves at all.
      const onSlider = event.target === slider;
      const across: Record<string, [number, number]> = onSlider
        ? {}
        : {
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
            ArrowUp: [0, -1],
            ArrowDown: [0, 1],
          };
      if (onSlider) {
        Object.assign(travelBy, {
          ArrowRight: 1,
          ArrowUp: 1,
          ArrowLeft: -1,
          ArrowDown: -1,
        });
      }
      if (event.key in travelBy) {
        motion.travelTo(
          wanted.along + (travelBy[event.key] * KEY_ZOOM) / travel.wholeWay,
        );
      } else if (event.key in across) {
        const [right, down] = across[event.key];
        const step =
          KEY_PAN *
          Math.min(canvas.clientWidth, canvas.clientHeight) *
          projection.photoPixelsPerPixel(wanted.along);
        motion.go(
          wanted.along,
          wanted.x + right * step,
          wanted.y + down * step,
        );
      } else if (event.key === "Home" || event.key === "0") motion.travelTo(0);
      else if (event.key === "End") motion.travelTo(1);
      else if (
        event.key.toLowerCase() === "n" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        choose(nextStar(event.shiftKey ? -1 : 1));
      } else return;
      event.preventDefault();
    },
    { signal },
  );
}
