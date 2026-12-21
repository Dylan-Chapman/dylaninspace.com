/** Draws the objects' outlines over the viewer's photograph in the dev server, to move, resize and turn by hand. */
import {
  frontMatterOf,
  handlesOf,
  movedBy,
  resizedTo,
  turnedTo,
  type Ellipse,
  type OutlinesToEdit,
} from "./outline-edit";
import { inRadians, isInside } from "../shared/outline";

const SVG = "http://www.w3.org/2000/svg";
// In pixels of the screen, so the handles are as easy to grab at any zoom.
const HANDLE_RADIUS = 6;
const TURN_REACH = 28;
const GRAB_WIDTH = 14;
const FROM: Record<OutlinesToEdit["objects"][number]["from"], string> = {
  entry: "From the entry",
  catalog: "From the catalog",
  nowhere: "No outline yet",
};
// A second outline line under the same object would stop the entry loading.
const PASTE: Record<OutlinesToEdit["objects"][number]["from"], string> = {
  entry: "Replace the outline line under",
  catalog: "Add this line under",
  nowhere: "Add this line under",
};

type Drag = "move" | "width" | "height" | "turn";

function setUp(card: HTMLElement, leavingPage: AbortSignal) {
  const objects: OutlinesToEdit["objects"] = JSON.parse(
    card.dataset.outlineEditor!,
  );
  const scale = Number(card.dataset.scale);
  const marks = card
    .closest("dialog")!
    .querySelector<HTMLElement>("[data-photo-marks]")!;
  const outlines = objects.map(({ outline }) => ({ ...outline }));
  const edited = objects.map(() => false);
  const remembered = `outline-editor:${location.pathname}`;
  const chosenName = sessionStorage.getItem(`${remembered}:chosen`);
  let chosen = Math.max(
    0,
    objects.findIndex(({ name }) => name === chosenName),
  );
  let on = sessionStorage.getItem(remembered) === "on";
  let right = sessionStorage.getItem(`${remembered}:side`) === "right";

  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute(
    "viewBox",
    `0 0 ${card.dataset.width} ${card.dataset.height}`,
  );
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("fill", "none");
  svg.setAttribute(
    "class",
    "pointer-events-none absolute inset-0 size-full overflow-visible",
  );
  marks.append(svg);

  const part = <T extends Element = HTMLElement>(name: string) =>
    card.querySelector<T>(`[data-outline-${name}]`)!;
  const toggle = part<HTMLButtonElement>("toggle");
  const chooseButtons = [
    ...card.querySelectorAll<HTMLButtonElement>("[data-outline-choose]"),
  ];
  const zoom = () =>
    Number(getComputedStyle(marks).getPropertyValue("--zoom")) || 1;
  const onScreen = (pixels: number) => pixels / zoom();

  const element = (
    name: string,
    attributes: Record<string, string | number>,
  ) => {
    const made = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(attributes))
      made.setAttribute(key, String(value));
    return made;
  };
  const ellipse = (
    { x, y, rx, ry, rotation }: Ellipse,
    rest: Record<string, string | number>,
  ) =>
    element("ellipse", {
      cx: x,
      cy: y,
      rx,
      ry,
      transform: `rotate(${rotation} ${x} ${y})`,
      ...rest,
    });
  const handle = (at: { x: number; y: number }, drag: Drag, cursor: string) => {
    const dot = element("circle", {
      cx: at.x,
      cy: at.y,
      r: onScreen(HANDLE_RADIUS),
      class: "fill-accent stroke-night-950",
      "stroke-width": onScreen(1.5),
      style: `pointer-events: all; cursor: ${cursor}`,
    });
    grab(dot, chosen, drag);
    return dot;
  };

  function draw() {
    svg.replaceChildren();
    svg.style.display = on ? "" : "none";
    if (!on) return;
    outlines.forEach((outline, i) => {
      const group = element("g", {});
      const isChosen = i === chosen;
      group.append(
        ellipse(outline, { class: "mark-edge" }),
        ellipse(outline, {
          class: isChosen ? "stroke-accent" : "mark-line",
          ...(isChosen && { "stroke-width": onScreen(1.5) }),
        }),
      );
      const grabbed = ellipse(outline, {
        stroke: "transparent",
        "stroke-width": onScreen(GRAB_WIDTH),
        style: "pointer-events: stroke; cursor: move",
      });
      grab(grabbed, i, "move");
      group.append(grabbed);
      svg.append(group);
    });
    const outline = outlines[chosen];
    if (!outline) return;
    const { width, height, top, turn } = handlesOf(
      outline,
      onScreen(TURN_REACH),
    );
    svg.append(
      element("line", {
        x1: top.x,
        y1: top.y,
        x2: turn.x,
        y2: turn.y,
        class: "stroke-accent",
        "stroke-width": onScreen(1),
      }),
      handle(outline, "move", "move"),
      handle(width, "width", "ew-resize"),
      handle(height, "height", "ns-resize"),
      handle(turn, "turn", "grab"),
    );
  }

  function describe() {
    part("card").hidden = !on;
    part("side").hidden = !on;
    card.toggleAttribute("data-right", right);
    toggle.setAttribute("aria-pressed", String(on));
    chooseButtons.forEach((button, i) =>
      button.setAttribute("aria-pressed", String(i === chosen)),
    );
    const object = objects[chosen];
    if (!object) return;
    part("paste").textContent = PASTE[object.from];
    part("under").textContent = object.under;
    part("line").textContent = frontMatterOf(outlines[chosen], scale);
    part("from").textContent = edited[chosen] ? "Edited" : FROM[object.from];
  }

  function choose(object: number) {
    chosen = object;
    sessionStorage.setItem(`${remembered}:chosen`, objects[object].name);
  }

  const update = () => {
    draw();
    describe();
  };

  // The photograph's pixel under the pointer, however the viewer has zoomed
  // and moved it.
  const pixelAt = (event: PointerEvent) =>
    new DOMPoint(event.clientX, event.clientY).matrixTransform(
      svg.getScreenCTM()!.inverse(),
    );

  // A drag on an outline or its handles changes it, and none of the
  // pointer's events reach the stage, so they don't also move the
  // photograph or choose a label.
  function grab(target: Element, object: number, drag: Drag) {
    target.addEventListener("pointerdown", (event) => {
      const down = event as PointerEvent;
      if (down.button !== 0) return;
      down.stopPropagation();
      startDrag(down, object, drag);
    });
    for (const kind of ["pointerup", "pointermove", "dblclick"]) {
      target.addEventListener(kind, (event) => event.stopPropagation());
    }
  }

  function startDrag(down: PointerEvent, object: number, drag: Drag) {
    down.preventDefault();
    choose(object);
    const start = pixelAt(down);
    const before = outlines[object];
    // Listened for on the window before anything else hears them, since
    // the outline under the pointer is drawn again as it moves.
    const moving = new AbortController();
    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerId !== down.pointerId) return;
        const at = pixelAt(event);
        outlines[object] =
          drag === "move"
            ? movedBy(before, at.x - start.x, at.y - start.y)
            : drag === "turn"
              ? turnedTo(before, at)
              : resizedTo(before, drag, at);
        edited[object] = true;
        update();
      },
      { capture: true, signal: moving.signal },
    );
    for (const end of ["pointerup", "pointercancel"]) {
      window.addEventListener(end, () => moving.abort(), {
        capture: true,
        signal: moving.signal,
      });
    }
    update();
  }

  // Shift-dragging anywhere inside the chosen outline moves it. A plain drag
  // there still moves the photograph, which may be zoomed in until the
  // outline fills the stage. Heard by the dialog first, so the photograph
  // doesn't also move.
  card.closest("dialog")!.addEventListener(
    "pointerdown",
    (event) => {
      const outline = outlines[chosen];
      const target = event.target;
      if (!on || !outline || !event.shiftKey || event.button !== 0) return;
      if (!(target instanceof Element) || card.contains(target)) return;
      if (!target.closest("[data-stage]")) return;
      const { x, y } = pixelAt(event);
      if (!isInside(inRadians(outline), [x, y])) return;
      event.stopImmediatePropagation();
      startDrag(event, chosen, "move");
    },
    { capture: true, signal: leavingPage },
  );

  for (const kind of ["pointerdown", "dblclick"]) {
    card.addEventListener(kind, (event) => event.stopPropagation(), {
      signal: leavingPage,
    });
  }
  toggle.addEventListener("click", () => {
    on = !on;
    sessionStorage.setItem(remembered, on ? "on" : "off");
    update();
  });
  part("side").addEventListener("click", () => {
    right = !right;
    sessionStorage.setItem(`${remembered}:side`, right ? "right" : "left");
    describe();
  });
  chooseButtons.forEach((button, i) =>
    button.addEventListener("click", () => {
      choose(i);
      update();
    }),
  );
  part("copy").addEventListener("click", async () => {
    const button = part("copy");
    const line = part("line");
    try {
      await navigator.clipboard.writeText(line.textContent!);
      button.textContent = "Copied";
    } catch {
      getSelection()?.selectAllChildren(line);
      button.textContent = "Selected";
    }
    setTimeout(() => (button.textContent = "Copy"), 1500);
  });
  part("reset").addEventListener("click", () => {
    outlines[chosen] = { ...objects[chosen].outline };
    edited[chosen] = false;
    update();
  });
  // The handles keep their size on the screen as the photograph zooms.
  const zooms = new MutationObserver(() => on && draw());
  zooms.observe(marks, { attributeFilter: ["style"] });
  leavingPage.addEventListener("abort", () => zooms.disconnect());
  update();
}

document.addEventListener("astro:page-load", () => {
  const leaving = new AbortController();
  document.addEventListener("astro:before-swap", () => leaving.abort(), {
    once: true,
  });
  for (const card of document.querySelectorAll<HTMLElement>(
    "[data-outline-editor]",
  )) {
    setUp(card, leaving.signal);
  }
});
