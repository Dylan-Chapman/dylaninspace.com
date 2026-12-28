/** Marks a recording's moments with a crosshair on the landscape in the dev server. */
import { devCard } from "@/components/common/viewer/dev/dev-card";
import { loadSpectrogram, readLoudness } from "../landscape/loudness";
import type { Moment } from "../landscape/renderer";
import { momentStart } from "../moment-start";
import { crosshairIn } from "./crosshair";
import {
  frontMatterOf,
  momentAt,
  withUnsaved,
  type PickedMoment,
} from "./picked-moments";
import { landscapeSurface } from "./pointing";

const CARD_ROOM = "21.75rem";
const SECONDS_PER_PIXEL_SCROLLED = 0.01;
// In pixels. Farther than this, a click is a drag that turns the landscape.
const CLICK_REACH = 4;

function setUp(picker: HTMLElement) {
  const dialog = picker.closest("dialog")!;
  const audio = dialog.querySelector("audio")!;
  const seconds = Number(dialog.dataset.seconds);
  const view = picker.closest<HTMLElement>("[data-landscape]")!;
  const svg = picker.querySelector<SVGSVGElement>("[data-crosshair]")!;
  const toCopy = picker.querySelector<HTMLElement>("[data-to-copy]")!;
  const tooFar = picker.querySelector<HTMLElement>("[data-too-far]")!;
  const list = picker.querySelector<HTMLElement>("[data-picked]")!;
  const row = picker.querySelector<HTMLTemplateElement>("[data-picked-row]")!;
  const saved = picker.dataset.momentPicker!;
  const card = devCard(
    picker.querySelector<HTMLElement>("[data-dev-card]")!,
    "moment-picker",
    () => void open(),
  );

  const entry: PickedMoment[] = JSON.parse(saved);
  const draft = card.recall("moments");
  const draftedFrom = card.recall("entry");
  let moments = entry;
  if (draft && draftedFrom === saved) moments = JSON.parse(draft);
  else if (draft && draftedFrom)
    moments = withUnsaved(entry, {
      marked: JSON.parse(draft),
      before: JSON.parse(draftedFrom),
    });
  let surface: ReturnType<typeof landscapeSurface> | undefined;
  let drawCrosshair: ReturnType<typeof crosshairIn> | undefined;
  let landscape: Moment | undefined;
  let pointer: PointerEvent | undefined;
  let pressedAt: PointerEvent | undefined;
  let held: PickedMoment | undefined;
  /** The one whose lines are given to copy. */
  let chosen: PickedMoment | undefined;
  /** Where the crosshair is locked. Its lines are given to copy before the chosen moment's. */
  let locked: Pick<PickedMoment, "at" | "frequency"> | undefined;

  async function open() {
    locked = undefined;
    save();
    view.style.cursor = card.on ? "crosshair" : "";
    // The card goes beside the landscape, so it covers none of it.
    view.style.marginLeft = card.on ? CARD_ROOM : "";
    view.style.overflow = card.on ? "visible" : "";
    // The entry's own names would cover the marks, and go out of date.
    for (const name of view.querySelectorAll<HTMLElement>("[data-at]"))
      name.hidden = card.on;
    if (card.on && !surface) {
      const spectrogram = await loadSpectrogram(picker.dataset.spectrogram!);
      if (!spectrogram) return;
      surface = landscapeSurface(readLoudness(spectrogram, seconds));
      drawCrosshair = crosshairIn(svg, surface);
    }
    draw();
  }

  const isClose = () => landscape !== undefined && landscape.running > 0.95;

  function draw() {
    tooFar.hidden = isClose();
    svg.style.display = card.on && isClose() ? "" : "none";
    if (!card.on || !landscape || !isClose()) return;
    const box = view.getBoundingClientRect();
    const pointed = held ?? locked ?? (pointer && pointedAt(pointer));
    drawCrosshair?.(landscape, box, inOrder(), pointed, locked !== undefined);
  }

  const inOrder = () => moments.toSorted((a, b) => a.at - b.at);

  function save() {
    card.remember("entry", saved);
    card.remember("moments", JSON.stringify(moments));
    const place = chosen && !locked ? inOrder().indexOf(chosen) : -1;
    [...list.children].forEach((item, i) =>
      item.toggleAttribute("data-chosen", i === place),
    );
    const given = locked ? { ...locked, label: "" } : chosen;
    toCopy.hidden = !given;
    card.give(given ? frontMatterOf(given) : "");
  }

  function listMoments() {
    list.replaceChildren(...inOrder().map(rowFor));
    save();
    draw();
  }

  function rowFor(moment: PickedMoment, i: number) {
    const made = row.content.cloneNode(true) as DocumentFragment;
    const label = made.querySelector("input")!;
    const hear = made.querySelector<HTMLElement>("[data-hear]")!;
    hear.textContent = String(i + 1);
    hear.addEventListener("click", () => {
      audio.currentTime = momentStart(moment.at);
      void audio.play();
    });
    label.value = moment.label;
    made.querySelector("li")!.addEventListener("focusin", () => {
      chosen = moment;
      locked = undefined;
      save();
      draw();
    });
    label.addEventListener("input", () => {
      moment.label = label.value;
      save();
    });
    made.querySelector("[data-remove]")!.addEventListener("click", () => {
      moments = moments.filter((other) => other !== moment);
      chosen = undefined;
      listMoments();
    });
    return made;
  }

  /** The time and frequency under the pointer, or at the top of the sound beside it. */
  function pointedAt({ clientX, clientY, ctrlKey }: MouseEvent) {
    if (!surface || !landscape || !isClose()) return undefined;
    const box = view.getBoundingClientRect();
    const place = { x: clientX - box.left, y: clientY - box.top };
    const find = ctrlKey ? surface.pointAt : surface.soundNear;
    const point = find(place, landscape, box);
    return point && momentAt(point, seconds);
  }

  /** Whether the pointer is on the landscape itself, not a handle or the card. */
  const isOnLandscape = ({ target }: Event) =>
    target === view || target instanceof HTMLCanvasElement;

  svg.addEventListener("pointerdown", (event) => {
    const mark = (event.target as SVGElement).dataset.mark;
    if (mark === undefined || event.button !== 0) return;
    // The landscape under the mark would turn, or its sound move on.
    event.stopPropagation();
    audio.pause();
    held = chosen = inOrder()[Number(mark)];
    locked = undefined;
    svg.setPointerCapture(event.pointerId);
  });
  svg.addEventListener("lostpointercapture", () => {
    if (held) focusLabelOf(held);
    held = undefined;
    draw();
  });
  view.addEventListener("pointerdown", (event) => {
    pressedAt = event.button === 0 && isOnLandscape(event) ? event : undefined;
  });
  view.addEventListener("pointermove", (event) => {
    if (!card.on) return;
    if (held) {
      Object.assign(held, pointedAt(event));
      listMoments();
      return;
    }
    const isTurning = pressedAt && !isStillClick(event);
    pointer = isOnLandscape(event) && !isTurning ? event : undefined;
    draw();
  });
  view.addEventListener("pointerup", (event) => {
    const isClick = card.on && isStillClick(event);
    pressedAt = undefined;
    const point = isClick ? (locked ?? pointedAt(event)) : undefined;
    if (!point) return;
    locked = undefined;
    audio.pause();
    const marked = { ...point, label: "" };
    moments.push(marked);
    chosen = marked;
    listMoments();
    focusLabelOf(marked);
  });
  view.addEventListener("contextmenu", (event) => {
    if (!card.on || !isOnLandscape(event)) return;
    event.preventDefault();
    locked = locked ? undefined : pointedAt(event);
    // The sound would move on under a crosshair that stays.
    if (locked) audio.pause();
    save();
    draw();
  });
  view.addEventListener("pointerleave", () => {
    pointer = undefined;
    draw();
  });
  view.addEventListener(
    "wheel",
    (event) => {
      if (
        !card.on ||
        !(isOnLandscape(event) || svg.contains(event.target as Node))
      )
        return;
      event.preventDefault();
      const scrolled =
        (event.deltaX || event.deltaY) * SECONDS_PER_PIXEL_SCROLLED;
      const time = audio.currentTime + scrolled;
      audio.currentTime = Math.min(seconds, Math.max(0, time));
    },
    { passive: false },
  );

  const isStillClick = ({ clientX, clientY }: PointerEvent) =>
    pressedAt !== undefined &&
    Math.hypot(clientX - pressedAt.clientX, clientY - pressedAt.clientY) <
      CLICK_REACH;

  function focusLabelOf(moment: PickedMoment) {
    list.querySelectorAll("input")[inOrder().indexOf(moment)]?.focus();
  }

  // Typing a label would otherwise play, skip or turn the landscape, and the
  // viewer would take the focus back.
  for (const kind of ["keydown", "click"])
    list.addEventListener(kind, (event) => {
      if ((event.target as Element).matches("input")) event.stopPropagation();
    });
  picker.querySelector("[data-reset]")!.addEventListener("click", () => {
    moments = JSON.parse(saved);
    chosen = undefined;
    listMoments();
  });
  view.addEventListener("landscape-drawn", (event) => {
    landscape = (event as CustomEvent<Moment>).detail;
    const { edge, span } = landscape;
    if (locked && (locked.at > edge || locked.at < edge - span)) {
      locked = undefined;
      save();
    }
    draw();
  });
  listMoments();
  void open();
}

document.addEventListener("astro:page-load", () => {
  document.querySelectorAll<HTMLElement>("[data-moment-picker]").forEach(setUp);
});
