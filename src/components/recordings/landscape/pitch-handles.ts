/** Two handles on the landscape's front edge, which the reader slides to choose the pitches to see and hear. */
import { formatPitch } from "@/utils/format";
import { pitchAtHeight } from "@/utils/pitch-scale";
import { frontEdge, pitchNear } from "./camera";
import { movedEnd, type PitchRange } from "./pitch-range";
import type { Moment } from "./renderer";

// In pixels.
const EDGE_ROOM = 8;
const LABEL_DROP = 12;
const LABEL_GAP = 14;

/** Finds the handles in the view, and returns how to place them. Calls `choose` when the reader moves one. */
export function pitchHandles(
  view: HTMLElement,
  choose: (pitches: PitchRange) => void,
) {
  let shown: Moment | undefined;
  const handles = (["low", "high"] as const).map((end) => {
    const element = view.querySelector<HTMLElement>(`[data-handle=${end}]`)!;
    return {
      end,
      element,
      slider: element.querySelector("input")!,
      label: view.querySelector<HTMLElement>(`[data-pitch=${end}]`)!,
      nameAtEdge: view.querySelector(`[data-pitch=${end}]`)!.textContent.trim(),
    };
  });

  for (const { end, element, slider } of handles) {
    const moveTo = (pitch: number) => {
      if (shown) choose(movedEnd(shown.pitches, end, pitch));
    };
    const pitchUnder = (event: PointerEvent) => {
      const box = view.getBoundingClientRect();
      return pitchNear(shown!.camera, shown!.size, {
        x: event.clientX - box.left,
        y: event.clientY - box.top,
        width: box.width,
        height: box.height,
      });
    };
    let grabbedOff = 0;
    element.addEventListener("pointerdown", (event) => {
      // The landscape around the handle would turn.
      event.stopPropagation();
      if (event.button !== 0 || !shown) return;
      element.setPointerCapture(event.pointerId);
      grabbedOff = shown.pitches[end] - pitchUnder(event);
    });
    element.addEventListener("pointermove", (event) => {
      if (!element.hasPointerCapture(event.pointerId)) return;
      moveTo(pitchUnder(event) + grabbedOff);
    });
    slider.addEventListener("input", () => moveTo(slider.valueAsNumber));
  }

  return function place(moment: Moment, turn: number) {
    shown = moment;
    const { camera, size, pitches } = moment;
    // Each name goes on the side away from the range, so the two stay apart
    // when the handles are close. Seen from the side, both are to the right of
    // the edge, clear of the drawing.
    const facing = Math.cos(turn);
    const under = Math.abs(facing);
    const shareToLeft = {
      low: Math.max(0, facing),
      high: Math.max(0, -facing),
    };
    for (const { end, element, slider, label, nameAtEdge } of handles) {
      const pitch = pitches[end];
      const { left, top } = frontEdge(camera, size, pitch);
      const x = left * view.clientWidth;
      const y = top * view.clientHeight;
      element.style.left = `${x}px`;
      element.style.top = `${y}px`;

      const atEdge = pitch === (end === "low" ? 0 : 1);
      const hertz = formatPitch(pitchAtHeight(pitch));
      label.textContent = atEdge ? nameAtEdge : hertz;
      slider.value = String(pitch);
      slider.setAttribute("aria-valuetext", hertz);
      const beside = y - label.offsetHeight / 2;
      label.style.left = `${x + LABEL_GAP * (1 - under)}px`;
      label.style.top = `${beside + (y + LABEL_DROP - beside) * under}px`;
      keepInside(label, shareToLeft[end]);
    }
  };
}

/** Moves a label left by a share of its own width, and keeps it inside the view. */
function keepInside(label: HTMLElement, share: number) {
  const width = label.offsetWidth;
  const farthest = label.offsetParent!.clientWidth - EDGE_ROOM - width;
  const wanted = label.offsetLeft - share * width;
  const left = Math.max(EDGE_ROOM, Math.min(farthest, wanted));
  label.style.translate = `${left - label.offsetLeft}px`;
}
