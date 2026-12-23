/** Runs a recording's play button, its volume and the slider over the whole recording. */
import { clockTime } from "@/utils/format";

/** Finds the controls in a recording's viewer. */
export function startPlayer(viewer: HTMLElement, audio: HTMLAudioElement) {
  const button = viewer.querySelector<HTMLElement>("[data-play]")!;
  const slider = viewer.querySelector<HTMLInputElement>("[data-seek]")!;
  const elapsed = viewer.querySelector<HTMLElement>("[data-time]")!;
  const length = clockTime(Number(viewer.dataset.seconds));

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
    if (audio.paused) void audio.play();
    else audio.pause();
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

  slider.addEventListener("input", () => {
    audio.currentTime = slider.valueAsNumber;
  });
  // Only the pointer clicks a slider, so the arrow keys move through a paused recording without playing it.
  slider.addEventListener("click", () => void audio.play());

  const volume = viewer.querySelector<HTMLElement>("[data-volume]")!;
  const volumeSlider = volume.querySelector("input")!;
  volume.hidden = !canSetVolume();
  volumeSlider.addEventListener("input", () => {
    audio.volume = volumeSlider.valueAsNumber;
  });

  // A browser can bring back the sliders' old places when the page is reloaded.
  showTime();
  volumeSlider.value = String(audio.volume);
}

/** Whether a page can set the volume. On iPhones and iPads only the device's own buttons can. */
function canSetVolume() {
  const audio = new Audio();
  audio.volume = 0.5;
  return audio.volume === 0.5;
}
