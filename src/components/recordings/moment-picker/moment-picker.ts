/** Marks a recording's moments on a close view of its spectrogram in the dev server. */
import { devCard } from "@/components/common/viewer/dev/dev-card";
import { heightOfFrequency } from "@/utils/frequency-scale";
import { loudestNear, type SoundPoint } from "../landscape/loudest-near";
import {
  loadSpectrogram,
  readLoudness,
  type Loudness,
} from "../landscape/loudness";
import { momentStart } from "../moment-start";
import { closeView } from "./close-view";
import {
  frontMatterOf,
  momentAt,
  viewStart,
  type PickedMoment,
} from "./picked-moments";

const SPAN_SECONDS = 10;
// In pixels.
const SNAP_REACH = 14;
const GRAB_REACH = 10;

function setUp(picker: HTMLElement) {
  const dialog = picker.closest("dialog")!;
  const audio = dialog.querySelector("audio")!;
  const seconds = Number(dialog.dataset.seconds);
  const span = Math.min(SPAN_SECONDS, seconds);
  const canvas = picker.querySelector<HTMLCanvasElement>("[data-close-view]")!;
  const list = picker.querySelector<HTMLElement>("[data-picked]")!;
  const row = picker.querySelector<HTMLTemplateElement>("[data-picked-row]")!;
  const saved = picker.dataset.momentPicker!;
  const card = devCard(
    picker.querySelector<HTMLElement>("[data-dev-card]")!,
    "moment-picker",
    () => void open(),
  );

  // Kept through a reload, but dropped once the entry itself changes.
  const isDraftCurrent = card.recall("entry") === saved;
  let moments: PickedMoment[] = JSON.parse(
    (isDraftCurrent && card.recall("moments")) || saved,
  );
  let loudness: Loudness | undefined;
  let draw: ReturnType<typeof closeView> | undefined;
  let held: PickedMoment | undefined;
  let pointed: PickedMoment | undefined;
  let asked = false;

  function drawSoon() {
    if (asked || !card.on || !draw) return;
    asked = true;
    requestAnimationFrame(() => {
      asked = false;
      draw!({
        start: viewStart(audio.currentTime, span, seconds),
        span,
        playing: audio.currentTime,
        moments: inOrder(),
        pointed,
      });
      if (!audio.paused) drawSoon();
    });
  }

  async function open() {
    if (card.on && !draw) {
      const spectrogram = await loadSpectrogram(picker.dataset.spectrogram!);
      if (!spectrogram) return;
      loudness = readLoudness(spectrogram, seconds);
      draw = closeView(canvas, spectrogram, seconds);
    }
    drawSoon();
  }

  const inOrder = () => moments.toSorted((a, b) => a.at - b.at);

  function save() {
    card.remember("entry", saved);
    card.remember("moments", JSON.stringify(moments));
    card.give(frontMatterOf(moments));
  }

  function listMoments() {
    save();
    list.replaceChildren(...inOrder().map(rowFor));
    drawSoon();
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
    label.addEventListener("input", () => {
      moment.label = label.value;
      save();
    });
    made.querySelector("[data-remove]")!.addEventListener("click", () => {
      moments = moments.filter((other) => other !== moment);
      listMoments();
    });
    return made;
  }

  /** The time and frequency under the pointer, or at the top of the sound beside it. */
  function pointAt(event: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    const start = viewStart(audio.currentTime, span, seconds);
    const point: SoundPoint = {
      time: start + ((event.clientX - box.left) / box.width) * span,
      frequency: 1 - (event.clientY - box.top) / box.height,
    };
    const reach = {
      time: (SNAP_REACH / box.width) * span,
      frequency: SNAP_REACH / box.height,
    };
    const top =
      event.shiftKey || !loudness ? point : loudestNear(loudness, point, reach);
    return momentAt(top, seconds);
  }

  function markUnder({ clientX, clientY }: PointerEvent) {
    const box = canvas.getBoundingClientRect();
    const start = viewStart(audio.currentTime, span, seconds);
    return moments.find(({ at, frequency }) => {
      const x = box.left + ((at - start) / span) * box.width;
      const y = box.top + (1 - heightOfFrequency(frequency)) * box.height;
      return Math.hypot(clientX - x, clientY - y) < GRAB_REACH;
    });
  }

  canvas.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
    if (event.button !== 0 || !loudness) return;
    // The sound would move on under a mark being placed.
    audio.pause();
    canvas.setPointerCapture(event.pointerId);
    held = markUnder(event);
    if (!held) {
      held = { ...pointAt(event), label: "" };
      moments.push(held);
    }
    pointed = undefined;
    listMoments();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (held) {
      Object.assign(held, pointAt(event));
      listMoments();
    } else {
      pointed = { ...pointAt(event), label: "" };
      drawSoon();
    }
  });
  canvas.addEventListener("lostpointercapture", () => {
    if (!held) return;
    const place = inOrder().indexOf(held);
    held = undefined;
    list.querySelectorAll("input")[place]?.focus();
  });
  canvas.addEventListener("pointerleave", () => {
    pointed = undefined;
    drawSoon();
  });
  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const pixels = event.deltaX || event.deltaY;
      const time = audio.currentTime + (pixels / canvas.clientWidth) * span;
      audio.currentTime = Math.min(seconds, Math.max(0, time));
    },
    { passive: false },
  );

  // Typing a label would otherwise play, skip or turn the landscape, and the
  // viewer would take the focus back.
  for (const kind of ["keydown", "click"])
    list.addEventListener(kind, (event) => {
      if ((event.target as Element).matches("input")) event.stopPropagation();
    });
  picker.querySelector("[data-reset]")!.addEventListener("click", () => {
    moments = JSON.parse(saved);
    listMoments();
  });
  for (const kind of ["play", "seeking"])
    audio.addEventListener(kind, drawSoon);
  new ResizeObserver(drawSoon).observe(canvas);
  listMoments();
  void open();
}

document.addEventListener("astro:page-load", () => {
  document.querySelectorAll<HTMLElement>("[data-moment-picker]").forEach(setUp);
});
