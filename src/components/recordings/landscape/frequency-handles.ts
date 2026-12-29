/** Two handles at the front of the landscape, on the line for the time being heard, which the reader slides to choose the frequencies to hear. */
import { formatFrequency } from "@/utils/format";
import { frequencyAtHeight } from "@/utils/frequency-scale";
import { frequencyNear, onGround } from "./camera";
import { movedEnd, type FrequencyRange } from "./frequency-range";
import type { Moment } from "./renderer";
import { heardAge } from "./rise";

// In pixels.
const EDGE_ROOM = 8;
const LABEL_DROP = 12;
const LABEL_GAP = 14;
const HANDLE_RADIUS = 10;

/** Finds the handles in the view, and returns how to place them. Calls `choose` when the reader moves one. */
export function frequencyHandles(
  view: HTMLElement,
  choose: (frequencies: FrequencyRange) => void,
) {
  let shown: Moment | undefined;
  const handles = (["low", "high"] as const).map((end) => {
    const element = view.querySelector<HTMLElement>(`[data-handle=${end}]`)!;
    return {
      end,
      element,
      slider: element.querySelector("input")!,
      label: view.querySelector<HTMLElement>(`[data-frequency=${end}]`)!,
      nameAtEdge: view
        .querySelector(`[data-frequency=${end}]`)!
        .textContent.trim(),
    };
  });

  for (const { end, element, slider } of handles) {
    const moveTo = (frequency: number) => {
      if (shown) choose(movedEnd(shown.frequencies, end, frequency));
    };
    const frequencyUnder = (event: PointerEvent) => {
      const box = view.getBoundingClientRect();
      const { camera, size } = shown!;
      return frequencyNear(camera, size, heardAge(shown!), {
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
      grabbedOff = shown.frequencies[end] - frequencyUnder(event);
    });
    element.addEventListener("pointermove", (event) => {
      if (!element.hasPointerCapture(event.pointerId)) return;
      moveTo(frequencyUnder(event) + grabbedOff);
    });
    slider.addEventListener("input", () => moveTo(slider.valueAsNumber));
  }

  return function place(moment: Moment, turn: number) {
    shown = moment;
    const { camera, size, frequencies } = moment;
    const age = heardAge(moment);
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
      const frequency = frequencies[end];
      const { left, top } = onGround(camera, size, frequency, age);
      const x = left * view.clientWidth;
      const y = top * view.clientHeight;
      element.style.left = `${x}px`;
      element.style.top = `${y}px`;

      const atEdge = frequency === (end === "low" ? 0 : 1);
      const hertz = formatFrequency(frequencyAtHeight(frequency));
      label.textContent = atEdge ? nameAtEdge : hertz;
      slider.value = String(frequency);
      slider.setAttribute("aria-valuetext", hertz);
      const beside = y - label.offsetHeight / 2;
      label.style.left = `${x + LABEL_GAP * (1 - under)}px`;
      label.style.top = `${beside + (y + LABEL_DROP - beside) * under}px`;
      const labelLeft = keepInside(label, shareToLeft[end]);
      // Tilted to straight overhead on a phone, there's no room beside the
      // handle, so the labels go over the high one and under the low one.
      const coversHandle =
        labelLeft < x + HANDLE_RADIUS &&
        labelLeft + label.offsetWidth > x - HANDLE_RADIUS &&
        Math.abs(label.offsetTop + label.offsetHeight / 2 - y) <
          label.offsetHeight / 2 + HANDLE_RADIUS;
      if (coversHandle) {
        const over = end === "high";
        label.style.top = `${over ? y - LABEL_DROP - label.offsetHeight : y + LABEL_DROP}px`;
      }
    }
  };
}

/** Moves a label left by a share of its own width, keeping it inside the view. Returns where its left side ends up. */
function keepInside(label: HTMLElement, share: number) {
  const width = label.offsetWidth;
  const farthest = label.offsetParent!.clientWidth - EDGE_ROOM - width;
  const wanted = label.offsetLeft - share * width;
  const left = Math.max(EDGE_ROOM, Math.min(farthest, wanted));
  label.style.translate = `${left - label.offsetLeft}px`;
  return left;
}
