/** Sets how loud a recording plays, with its slider or the up and down arrow keys. */
import { isForViewer } from "./arrow-keys";

const HIGHLIGHT_MS = 1000;

export function followVolume(viewer: HTMLElement, audio: HTMLAudioElement) {
  const control = viewer.querySelector<HTMLElement>("[data-volume]")!;
  const slider = control.querySelector("input")!;
  const setVolume = () => (audio.volume = slider.valueAsNumber);

  control.hidden = !canSetVolume();
  // A browser can bring back the slider's old place when the page is reloaded.
  slider.value = String(audio.volume);
  slider.addEventListener("input", setVolume);

  // Draws the eye to the slider when a key moves it, since the reader is likely
  // looking at the landscape.
  let highlightEnds: number | undefined;
  function highlight() {
    control.toggleAttribute("data-highlighted", true);
    clearTimeout(highlightEnds);
    highlightEnds = window.setTimeout(
      () => control.removeAttribute("data-highlighted"),
      HIGHLIGHT_MS,
    );
  }

  viewer.addEventListener("keydown", (event) => {
    const isArrow = event.key === "ArrowUp" || event.key === "ArrowDown";
    if (!isArrow || event.shiftKey || !isForViewer(event)) return;
    // Otherwise the timeline would move by a step of its own.
    event.preventDefault();
    if (event.key === "ArrowUp") slider.stepUp();
    else slider.stepDown();
    setVolume();
    highlight();
  });
}

/** Whether a page can set the volume. On iPhones and iPads only the device's own buttons can. */
function canSetVolume() {
  const audio = new Audio();
  audio.volume = 0.5;
  return audio.volume === 0.5;
}
