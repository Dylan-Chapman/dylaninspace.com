/** Runs a recording's play button, its volume and its timeline. */
import { clockTime } from "@/utils/format";
import { playOnceReady } from "./play-once-ready";
import { playOrStartOver } from "./recording-end";
import { followTimeline } from "./timeline";
import { followVolume } from "./volume";

/** Finds the controls in a recording's viewer. Returns how to play and pause it from elsewhere. */
export function startPlayer(
  viewer: HTMLElement,
  audio: HTMLAudioElement,
  /** Told when it plays or pauses, or a start that was waiting is called off. */
  playingChanged: () => void,
) {
  const button = viewer.querySelector<HTMLElement>("[data-play]")!;
  const slider = viewer.querySelector<HTMLInputElement>("[data-seek]")!;
  const elapsed = viewer.querySelector<HTMLElement>("[data-time]")!;
  const seconds = Number(viewer.dataset.seconds);
  const length = clockTime(seconds);

  function showTime() {
    const time = clockTime(audio.currentTime);
    slider.value = String(audio.currentTime);
    if (elapsed.textContent === time) return;
    slider.setAttribute("aria-valuetext", `${time} of ${length}`);
    elapsed.textContent = time;
  }

  // The browser reports the time only a few times a second, too seldom for the line to move smoothly.
  function followPlaying() {
    showTime();
    if (!audio.paused && audio.isConnected) {
      requestAnimationFrame(followPlaying);
    }
  }

  let start: ReturnType<typeof playOnceReady> | undefined;
  const isPlayingOrAboutTo = () => !audio.paused || !!start?.isWaiting();

  function showPlaying() {
    const playing = isPlayingOrAboutTo();
    button.toggleAttribute("data-playing", playing);
    button.setAttribute("aria-label", playing ? "Pause" : "Play");
    playingChanged();
  }

  /** Says whether it was playing, or about to. */
  function pause() {
    const wasPlaying = isPlayingOrAboutTo();
    start?.callOff();
    audio.pause();
    showPlaying();
    return wasPlaying;
  }

  audio.addEventListener("play", showPlaying);
  audio.addEventListener("play", followPlaying);
  audio.addEventListener("pause", showPlaying);
  audio.addEventListener("seeking", showTime);

  function playOrPause() {
    if (!pause()) playOrStartOver(audio, seconds);
  }
  button.addEventListener("click", playOrPause);
  // A button clicked with the mouse would take focus, and then the space bar.
  viewer.addEventListener("mousedown", (event) => {
    if ((event.target as Element).closest("button")) event.preventDefault();
  });
  viewer.addEventListener("keydown", (event) => {
    // The space bar presses a button that has focus, and scrolls the card.
    const isTaken = (event.target as Element).closest("button, [popover]");
    if (event.key !== " " || isTaken) return;
    event.preventDefault();
    if (!event.repeat) playOrPause();
  });

  followTimeline(viewer, slider, audio, pause);
  followVolume(viewer, audio);

  // A browser can bring back the slider's old place when the page is reloaded.
  showTime();

  return {
    pause,
    isPlayingOrAboutTo,
    /** Shows it as playing at once, though the sound waits for `ready`. */
    playOnceReady(ready: Promise<unknown>) {
      start?.callOff();
      start = playOnceReady(audio, seconds, ready, showPlaying);
      showPlaying();
    },
  };
}
