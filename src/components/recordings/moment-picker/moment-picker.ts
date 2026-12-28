/** Marks a recording's moments with a crosshair on the landscape in the dev server. */
import { devCard } from "@/components/common/viewer/dev/dev-card";
import { loadSpectrogram, readLoudness } from "../landscape/loudness";
import type { Moment } from "../landscape/renderer";
import { momentStart } from "../moment-start";
import { crosshairIn } from "./crosshair";
import { landscapePointer } from "./landscape-pointer";
import { markedMoments } from "./marked-moments";
import { momentList } from "./moment-list";
import { frontMatterOf, momentAt, type PickedMoment } from "./picked-moments";
import { landscapeSurface } from "./pointing";

const CARD_ROOM = "21.75rem";

function setUp(picker: HTMLElement) {
  const dialog = picker.closest("dialog")!;
  const audio = dialog.querySelector("audio")!;
  const seconds = Number(dialog.dataset.seconds);
  const view = picker.closest<HTMLElement>("[data-landscape]")!;
  const svg = picker.querySelector<SVGSVGElement>("[data-crosshair]")!;
  const names = view.querySelector<HTMLElement>("[data-names]");
  const toCopy = picker.querySelector<HTMLElement>("[data-to-copy]")!;
  const tooFar = picker.querySelector<HTMLElement>("[data-too-far]")!;
  const card = devCard(
    picker.querySelector<HTMLElement>("[data-dev-card]")!,
    "moment-picker",
    () => void switched(),
  );
  const marked = markedMoments(card, picker.dataset.momentPicker!);

  let surface: ReturnType<typeof landscapeSurface> | undefined;
  let drawCrosshair: ReturnType<typeof crosshairIn> | undefined;
  let landscape: Moment | undefined;
  let pointer: PointerEvent | undefined;
  let held: PickedMoment | undefined;
  /** The one whose lines are given to copy. */
  let chosen: PickedMoment | undefined;
  /** Where the crosshair is locked. Its lines are given to copy before the chosen moment's. */
  let locked: Pick<PickedMoment, "at" | "frequency"> | undefined;

  const list = momentList(picker, {
    hear(moment) {
      audio.currentTime = momentStart(moment.at);
      void audio.play();
    },
    choose(moment) {
      chosen = moment;
      locked = undefined;
      giveLines();
      draw();
    },
    label(moment, words) {
      moment.label = words;
      marked.remember();
      giveLines();
    },
    remove(moment) {
      marked.remove(moment);
      chosen = undefined;
      changed();
    },
  });

  landscapePointer(view, svg, () => card.on, {
    point(event) {
      pointer = event;
      draw();
    },
    click(event) {
      const point = locked ?? pointedAt(event);
      if (!point) return;
      audio.pause();
      locked = undefined;
      chosen = { ...point, label: "" };
      marked.add(chosen);
      changed();
      list.focusLabelOf(chosen);
    },
    lock(event) {
      locked = locked ? undefined : pointedAt(event);
      // The sound would move on under a crosshair that stays.
      if (locked) audio.pause();
      giveLines();
      draw();
    },
    grabMark(mark) {
      audio.pause();
      held = chosen = marked.inOrder()[mark];
      locked = undefined;
    },
    dragMark(event) {
      Object.assign(held!, pointedAt(event));
      changed();
    },
    dropMark() {
      const dropped = held!;
      held = undefined;
      list.focusLabelOf(dropped);
      draw();
    },
    scroll(by) {
      const time = audio.currentTime + by;
      audio.currentTime = Math.min(seconds, Math.max(0, time));
    },
  });

  /** Makes room for the card, or gives it back, when the reader flips the switch. */
  async function switched() {
    locked = undefined;
    giveLines();
    view.style.cursor = card.on ? "crosshair" : "";
    // The card goes beside the landscape, so it covers none of it.
    view.style.marginLeft = card.on ? CARD_ROOM : "";
    view.style.overflow = card.on ? "visible" : "";
    // The entry's own names would cover the marks, and go out of date.
    // They're measured while they're hidden, so they have to keep their size.
    if (names) {
      names.inert = card.on;
      names.style.opacity = card.on ? "0" : "";
    }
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
    const isLocked = locked !== undefined;
    drawCrosshair?.(landscape, box, marked.inOrder(), pointed, isLocked);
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

  function giveLines() {
    list.highlight(locked ? undefined : chosen);
    const given = locked ? { ...locked, label: "" } : chosen;
    toCopy.hidden = !given;
    card.give(given ? frontMatterOf(given) : "");
  }

  function changed() {
    marked.remember();
    list.show(marked.inOrder());
    giveLines();
    draw();
  }

  picker.querySelector("[data-reset]")!.addEventListener("click", () => {
    marked.reset();
    chosen = undefined;
    changed();
  });
  view.addEventListener("landscape-drawn", (event) => {
    landscape = (event as CustomEvent<Moment>).detail;
    const { edge, span } = landscape;
    if (locked && (locked.at > edge || locked.at < edge - span)) {
      locked = undefined;
      giveLines();
    }
    draw();
  });
  changed();
  void switched();
}

document.addEventListener("astro:page-load", () => {
  document.querySelectorAll<HTMLElement>("[data-moment-picker]").forEach(setUp);
});
