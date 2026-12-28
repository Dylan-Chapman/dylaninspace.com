/** Runs a recording's play button, its volume and its timeline. */
import { clockTime } from "@/utils/format";
import { isAtEnd } from "./recording-end";
import { followTimeline } from "./timeline";
import { followVolume } from "./volume";

/** Finds the controls in a recording's viewer. */
export function startPlayer(viewer: HTMLElement, audio: HTMLAudioElement) {
  const button = viewer.querySelector<HTMLElement>("[data-play]")!;
  const slider = viewer.querySelector<HTMLInputElement>("[data-seek]")!;
  const elapsed = viewer.querySelector<HTMLElement>("[data-time]")!;
  const seconds = Number(viewer.dataset.seconds);
  const length = clockTime(seconds);

  function showTime() {
    const time = clockTime(audio.currentTime);
    slider.value = String(audio.currentTime);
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

  function showPlaying() {
    button.toggleAttribute("data-playing", !audio.paused);
    button.setAttribute("aria-label", audio.paused ? "Play" : "Pause");
  }

  audio.addEventListener("play", showPlaying);
  audio.addEventListener("play", followPlaying);
  audio.addEventListener("pause", showPlaying);
  audio.addEventListener("seeking", showTime);

  function playOrPause() {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    if (isAtEnd(audio, seconds)) audio.currentTime = 0;
    void audio.play();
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

  followTimeline(viewer, slider, audio);
  followVolume(viewer, audio);

  // A browser can bring back the slider's old place when the page is reloaded.
  showTime();
}
