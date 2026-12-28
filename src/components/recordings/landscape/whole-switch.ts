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
  let chosen: boolean | undefined;
  let whole = true;
  let wholeUnlessChosen = true;

  /** Before anything has played, closing in would show nothing. */
  const isAtStart = () => audio.paused && audio.currentTime === 0;

  function update() {
    whole = isAtStart() || (chosen ?? wholeUnlessChosen);
    button.setAttribute("aria-pressed", String(whole));
    button.setAttribute("aria-disabled", String(isAtStart()));
    changed();
  }

  function followPlaying() {
    wholeUnlessChosen = reducedMotion || isAtStart() || audio.ended;
    update();
  }

  button.addEventListener("click", () => {
    if (isAtStart()) return;
    chosen = !whole;
    update();
  });
  audio.addEventListener("play", followPlaying);
  audio.addEventListener("ended", followPlaying);
  audio.addEventListener("seeking", update);

  return {
    get showsWhole() {
      return whole;
    },
    /** Forgets what the reader chose, for when the viewer opens again. */
    startOver() {
      chosen = undefined;
      followPlaying();
    },
  };
}
