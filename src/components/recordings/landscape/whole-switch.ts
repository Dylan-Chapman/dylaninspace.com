/** Switches the landscape between the whole recording and the last few seconds played. */
import { isAtEnd } from "../recording-end";

// A sound paused as soon as it starts has already moved on a little from 0.
const START_SECONDS = 0.1;

/**
 * Until the reader chooses, the whole recording shows at its start and end, and
 * the last few seconds in between, or the whole throughout with reduced motion.
 * Calls `changed` when what it shows may have changed.
 */
export function wholeSwitch(
  viewer: HTMLElement,
  audio: HTMLAudioElement,
  isPlaying: () => boolean,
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
  const isAtStart = () => !isPlaying() && audio.currentTime < START_SECONDS;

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
  for (const event of ["ended", "seeking"]) {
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
    /** Call it when the sound plays or pauses, or is about to. */
    update,
    /** Forgets what the reader chose, for when the viewer opens again. */
    startOver() {
      chosen = undefined;
      update();
    },
  };
}
