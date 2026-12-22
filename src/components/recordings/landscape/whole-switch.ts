/** Switches the landscape between the whole recording and the last few seconds played. */

/**
 * Playing closes in on the last few seconds and the end brings the whole
 * recording back, until the reader chooses how much to see. Standing still
 * suits a reader who prefers less motion. Calls `changed` when what it shows
 * may have changed.
 */
export function wholeSwitch(
  viewer: HTMLElement,
  audio: HTMLAudioElement,
  reducedMotion: boolean,
  changed: () => void,
) {
  const button = viewer.querySelector<HTMLElement>("[data-whole]")!;
  let chosen = reducedMotion;
  let whole = true;

  function showWhole(next: boolean) {
    whole = next;
    button.setAttribute("aria-pressed", String(whole));
    changed();
  }

  /** Before anything has played, and once it's all over, closing in would show nothing. */
  function followPlaying() {
    const atStart = audio.paused && audio.currentTime === 0;
    if (!chosen) showWhole(atStart || audio.ended);
  }

  button.addEventListener("click", () => {
    chosen = true;
    showWhole(!whole);
  });
  audio.addEventListener("play", followPlaying);
  audio.addEventListener("ended", followPlaying);

  return {
    get showsWhole() {
      return whole;
    },
    followPlaying,
  };
}
