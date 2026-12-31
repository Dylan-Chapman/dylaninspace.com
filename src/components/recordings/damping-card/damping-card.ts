/** Sets a recording's damping by hand on its spectrogram in the dev server, while listening to it. */
import { stringify } from "yaml";
import { devCard } from "@/components/common/viewer/dev/dev-card";
import { dampingNote, type Damping, type Patch } from "@/utils/damping";
import { dampedAudio } from "./damped-audio";
import { dampingMap } from "./damping-map";

// Long enough that dragging a slider doesn't start over at each step.
const SETTLED_MS = 300;

function setUp(element: HTMLElement) {
  const dialog = element.closest("dialog")!;
  const audio = dialog.querySelector("audio")!;
  const seconds = Number(dialog.dataset.seconds);
  const find = <T extends HTMLElement>(name: string) =>
    element.querySelector<T>(`[data-${name}]`)!;
  const sound = find<HTMLInputElement>("sound");
  const heard = find("heard");
  const line = find("now");
  const working = find("working");
  const settings = find<HTMLFieldSetElement>("chosen-patch");
  const strength = find<HTMLInputElement>("decibels");
  const fade = find<HTMLInputElement>("fade");
  const values = find("values");
  const note = find("note");

  const saved = element.dataset.dampingCard!;
  const card = devCard(find("dev-card"), "damping-card", update);
  const entry: Damping = JSON.parse(saved);
  // Once the entry has other damping, what was being tried is out of date.
  const draft =
    card.recall("entry") === saved ? card.recall("damping") : undefined;
  let damping: Damping = draft ? JSON.parse(draft) : structuredClone(entry);
  let chosen: Patch | undefined;
  let hearsDamped = true;
  let settling: number | undefined;

  const hear = dampedAudio(audio, entry.patches);
  const draw = dampingMap(find("damping-map"), seconds, {
    choose(patch) {
      chosen = patch;
      update();
    },
    change: replace,
    seek: (time) => (audio.currentTime = time),
  });

  function replace(before: Patch | undefined, after: Patch) {
    const { patches } = damping;
    damping.patches = before
      ? patches.map((patch) => (patch === before ? after : patch))
      : [...patches, after];
    chosen = after;
    update();
  }

  function update() {
    card.remember("entry", saved);
    card.remember("damping", JSON.stringify(damping));
    if (!card.on) {
      hearSoon();
      return;
    }
    draw(damping.patches, chosen);
    if (sound.value !== damping.sound) sound.value = damping.sound;
    heard.setAttribute("aria-pressed", String(hearsDamped));
    settings.disabled = !chosen;
    if (chosen) {
      strength.valueAsNumber = chosen.decibels;
      fade.valueAsNumber = chosen.fade;
    }
    values.textContent = chosen
      ? `${chosen.from}–${chosen.to} s, ${chosen.low}–${chosen.high} Hz, ${chosen.decibels} dB, fade ${chosen.fade}`
      : "Click a patch to change it.";
    const named = {
      sound: damping.sound.trim() || "What is turned down",
      patches: damping.patches,
    };
    const any = damping.patches.length > 0;
    note.textContent = any
      ? `The page will say: ${dampingNote(named, seconds)}`
      : "";
    card.give(any ? frontMatterOf(named) : "");
    hearSoon();
  }

  function hearSoon() {
    clearTimeout(settling);
    settling = window.setTimeout(async () => {
      const patches = card.on
        ? hearsDamped
          ? damping.patches
          : []
        : entry.patches;
      working.hidden = false;
      try {
        await hear(patches);
      } catch (error) {
        console.error(error);
      }
      working.hidden = true;
    }, SETTLED_MS);
  }

  function followTime() {
    line.style.left = `${(audio.currentTime / seconds) * 100}%`;
    if (!audio.paused && audio.isConnected) requestAnimationFrame(followTime);
  }

  for (const event of ["play", "seeking", "loadedmetadata"])
    audio.addEventListener(event, followTime);
  sound.addEventListener("input", () => {
    damping.sound = sound.value;
    update();
  });
  // Typing would otherwise play, skip or turn the landscape, and the viewer
  // would take the focus back.
  for (const kind of ["keydown", "click"])
    sound.addEventListener(kind, (event) => event.stopPropagation());
  for (const slider of [strength, fade])
    slider.addEventListener("input", () => {
      if (!chosen) return;
      replace(chosen, {
        ...chosen,
        decibels: strength.valueAsNumber,
        fade: fade.valueAsNumber,
      });
    });
  heard.addEventListener("click", () => {
    hearsDamped = !hearsDamped;
    update();
  });
  find("remove").addEventListener("click", () => {
    damping.patches = damping.patches.filter((patch) => patch !== chosen);
    chosen = undefined;
    update();
  });
  find("reset").addEventListener("click", () => {
    damping = structuredClone(entry);
    chosen = undefined;
    update();
  });
  update();
}

/** The entry's lines, with each patch on one. */
function frontMatterOf({ sound, patches }: Damping) {
  const inOneLine = (value: unknown) =>
    stringify(value, { collectionStyle: "flow", lineWidth: 0 }).trim();
  return [
    "damping:",
    `  sound: ${inOneLine(sound)}`,
    "  patches:",
    ...patches.map((patch) => `    - ${inOneLine(patch)}`),
  ].join("\n");
}

document.addEventListener("astro:page-load", () => {
  document.querySelectorAll<HTMLElement>("[data-damping-card]").forEach(setUp);
});
