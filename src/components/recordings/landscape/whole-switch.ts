/** Switches the landscape between the whole recording and the last few seconds played. */

/**
 * Playing closes in on the last few seconds and the end brings the whole
 * recording back, until the reader chooses how much to see. Standing still
 * suits a reader who prefers less motion. Calls `changed` when what it shows
 * may have changed.
 */
export function wholeSwitch(
  recording: HTMLElement,
  audio: HTMLAudioElement,
  reducedMotion: boolean,
  changed: () => void,
) {
  const box = recording.querySelector<HTMLInputElement>("[data-whole]")!;
  let chosen = reducedMotion;

  function showWhole(whole: boolean) {
    if (!chosen) box.checked = whole;
    changed();
  }

  box.addEventListener("change", () => {
    chosen = true;
    changed();
  });
  audio.addEventListener("play", () => showWhole(false));
  audio.addEventListener("ended", () => showWhole(true));
  // A browser can bring back the box's old state when the page is reloaded,
  // and the recording may have started while the drawing loaded.
  box.checked = chosen || audio.paused;

  return {
    get showsWhole() {
      return box.checked;
    },
    closeIn: () => showWhole(false),
  };
}
