/** Draws the patches over the spectrogram, shaded by how far each place is turned down, and follows the pointer on them. */
import { decibelsDown, MOST_DECIBELS, type Patch } from "@/utils/damping";
import { heightOfFrequency } from "@/utils/frequency-scale";
import {
  dragged,
  gripAt,
  patchBetween,
  type Grip,
  type Spot,
} from "./patch-shape";

const REACH_PIXELS = 7;
const DARKEST = 0.75;

interface Actions {
  choose: (patch?: Patch) => void;
  /** Called through a drag, with the patch as it was before and as it is now. */
  change: (before: Patch | undefined, after: Patch) => void;
  /** Called when the reader clicks where there's no patch, with a time in seconds. */
  seek: (time: number) => void;
}

/** Returns how to draw the patches, which are also the ones the pointer can take hold of. */
export function dampingMap(
  map: HTMLElement,
  seconds: number,
  actions: Actions,
) {
  const canvas = map.querySelector("canvas")!;
  const outlines = map.querySelector<HTMLElement>("[data-outlines]")!;
  let shown: Patch[] = [];
  let drag:
    { start: Spot; grip: Grip; original?: Patch; current?: Patch } | undefined;

  const reachNow = (): Spot => ({
    across: REACH_PIXELS / map.clientWidth,
    up: REACH_PIXELS / map.clientHeight,
  });
  function spotAt({ clientX, clientY }: PointerEvent): Spot {
    const { left, top, width, height } = map.getBoundingClientRect();
    const share = (value: number) => Math.min(1, Math.max(0, value));
    return {
      across: share((clientX - left) / width),
      up: share(1 - (clientY - top) / height),
    };
  }
  /** The topmost patch at a place, and how it would be held. */
  function heldAt(spot: Spot) {
    const reach = reachNow();
    for (const patch of shown.toReversed()) {
      const grip = gripAt(patch, spot, reach, seconds);
      if (grip) return { patch, grip };
    }
    return undefined;
  }

  map.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const start = spotAt(event);
    const held = event.ctrlKey ? undefined : heldAt(start);
    drag = {
      start,
      grip: held?.grip ?? [],
      original: held?.patch,
      current: held?.patch,
    };
    map.setPointerCapture(event.pointerId);
    actions.choose(held?.patch);
  });
  map.addEventListener("pointermove", (event) => {
    const end = spotAt(event);
    if (!drag) {
      map.style.cursor = cursorFor(
        event.ctrlKey ? undefined : heldAt(end)?.grip,
      );
      return;
    }
    const { start, grip, original, current } = drag;
    const reach = reachNow();
    const isStill =
      Math.abs(end.across - start.across) < reach.across &&
      Math.abs(end.up - start.up) < reach.up;
    if (isStill && current === original) return;
    drag.current = original
      ? dragged(original, grip, { start, end, reach }, seconds)
      : patchBetween(start, end, reach, seconds);
    actions.change(current, drag.current);
  });
  map.addEventListener("lostpointercapture", () => {
    if (drag && !drag.current) actions.seek(drag.start.across * seconds);
    drag = undefined;
  });

  return function draw(patches: Patch[], chosen?: Patch) {
    shown = patches;
    shade(canvas, patches, seconds);
    outlines.replaceChildren(
      ...patches.map((patch) => {
        const outline = document.createElement("div");
        const { from, to, low, high } = patch;
        outline.className =
          "absolute border border-ink-muted data-chosen:border-accent";
        outline.toggleAttribute("data-chosen", patch === chosen);
        outline.style.left = `${(from / seconds) * 100}%`;
        outline.style.right = `${(1 - to / seconds) * 100}%`;
        outline.style.bottom = `${heightOfFrequency(low) * 100}%`;
        outline.style.top = `${(1 - heightOfFrequency(high)) * 100}%`;
        return outline;
      }),
    );
  };
}

function cursorFor(grip?: Grip) {
  if (!grip) return "crosshair";
  const side = grip.find((edge) => edge === "from" || edge === "to");
  const end = grip.find((edge) => edge === "low" || edge === "high");
  if (side && end)
    return (side === "from") === (end === "high")
      ? "nwse-resize"
      : "nesw-resize";
  if (side) return "ew-resize";
  return end ? "ns-resize" : "move";
}

/** Covers each place more the farther it's turned down. */
function shade(canvas: HTMLCanvasElement, patches: Patch[], seconds: number) {
  const { width, height } = canvas;
  const context = canvas.getContext("2d")!;
  context.clearRect(0, 0, width, height);
  if (patches.length === 0) return;
  context.fillStyle = getComputedStyle(canvas).getPropertyValue("--accent");
  const down = decibelsDown(patches, seconds);
  for (let x = 0; x < width; x++)
    for (let y = 0; y < height; y++) {
      const decibels = down(
        ((x + 0.5) / width) * seconds,
        1 - (y + 0.5) / height,
      );
      if (decibels === 0) continue;
      context.globalAlpha = (decibels / MOST_DECIBELS) * DARKEST;
      context.fillRect(x, y, 1, 1);
    }
}
