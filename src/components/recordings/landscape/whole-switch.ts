/** Switches the landscape between the whole recording and the last few seconds played. */
import { isAtEnd } from "../recording-end";

/**
 * Until the reader chooses how much to see, the whole recording shows before
 * it starts and once it has ended, and anywhere between shows the last few
 * seconds. A reader who prefers less motion always starts with the whole.
 * Calls `changed` when what it shows may have changed.
 */
export function wholeSwitch(
  viewer: HTMLElement,
  audio: HTMLAudioElement,
  reducedMotion: boolean,
  changed: () => void,
) {
  const button = viewer.querySelector<HTMLElement>("[data-whole]")!;
  const timeline = viewer.querySelector<HTMLElement>("[data-seek]")!;
  const seconds = Number(viewer.dataset.seconds);
  let chosen: boolean | undefined;
  let whole = true;
  let timelineHeld = false;

  /** Before anything has played, closing in would show nothing. */
  const isAtStart = () => audio.paused && audio.currentTime === 0;

  function update() {
    const showsAll = reducedMotion || isAtEnd(audio, seconds);
    const next = isAtStart() || (chosen ?? showsAll);
    // A drag can touch either end on its way, so it zooms out only once it's over.
    if (!next || !timelineHeld) whole = next;
    button.setAttribute("aria-pressed", String(whole));
    button.setAttribute("aria-disabled", String(isAtStart()));
    changed();
  }

  button.addEventListener("click", () => {
    if (isAtStart()) return;
    chosen = !whole;
    update();
  });
  for (const event of ["play", "ended", "seeking"]) {
    audio.addEventListener(event, update);
  }
  timeline.addEventListener("gotpointercapture", () => {
    timelineHeld = true;
  });
  timeline.addEventListener("lostpointercapture", () => {
    timelineHeld = false;
    update();
  });

  return {
    get showsWhole() {
      return whole;
    },
    /** Forgets what the reader chose, for when the viewer opens again. */
    startOver() {
      chosen = undefined;
      update();
    },
  };
}
