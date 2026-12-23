/** The 3D view's keys; Escape deselects a chosen star or object before it closes the viewer. */
import {
  isPlainKey,
  isViewerKey,
} from "@/components/common/viewer/viewer-keys";
import type { Heading } from "./gestures";
import type { Motion } from "./motion";
import type { Projection, StageSize } from "./projection";
import type { Travel } from "./travel";

// How far one press of a key travels, in the steps scrolling travels by, and
// how far it moves the photograph across the stage, as a share of the stage.
const KEY_ZOOM = 0.1;
const KEY_PAN = 0.1;

export function viewKeys(
  dialog: HTMLElement | null,
  slider: HTMLInputElement,
  stage: StageSize,
  {
    motion,
    travel,
    projection,
    chosen,
    choose,
    next,
    onTravel,
    headingFor,
    signal,
  }: {
    motion: Motion;
    travel: Travel;
    projection: Projection;
    chosen: () => number;
    choose: (choice: number) => void;
    /** The star or object after the chosen one, or before it with -1. */
    next: (step: 1 | -1) => number;
    /** Called when a key moves the view, with which way it travels, if it does. */
    onTravel: (heading?: Heading) => void;
    /** The photograph's pixel that traveling forward heads for, if not the middle of the view. */
    headingFor: () => { x: number; y: number } | undefined;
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
      const onSlider = event.target === slider;
      if (onSlider ? !isPlainKey(event) : !isViewerKey(event)) return;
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
        const forward = travelBy[event.key] > 0;
        onTravel({ forward });
        motion.travelTo(
          wanted.along + (travelBy[event.key] * KEY_ZOOM) / travel.wholeWay,
          { toward: forward ? headingFor() : undefined },
        );
      } else if (event.key in across) {
        onTravel();
        const [right, down] = across[event.key];
        const step =
          KEY_PAN *
          Math.min(stage.clientWidth, stage.clientHeight) *
          projection.photoPixelsPerPixel(wanted.along);
        motion.navigate(
          wanted.along,
          wanted.x + right * step,
          wanted.y + down * step,
        );
      } else if (event.key === "Home" || event.key === "0") {
        onTravel({ forward: false });
        motion.glideTo(travel.start);
      } else if (event.key === "End") {
        onTravel({ forward: true });
        motion.glideTo(1, headingFor());
      } else if (event.key.toLowerCase() === "n") {
        choose(next(event.shiftKey ? -1 : 1));
      } else return;
      event.preventDefault();
    },
    { signal },
  );
}
