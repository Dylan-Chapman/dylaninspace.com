/** Runs a recording's play button, its volume and the slider over the whole recording, and plays from the moment the reader chooses. */
import { clockTime } from "@/utils/format";

function startPlayer(recording: HTMLElement) {
  const audio = recording.querySelector("audio")!;
  const button = recording.querySelector<HTMLElement>("[data-play]")!;
  const slider = recording.querySelector<HTMLInputElement>("[data-seek]")!;
  const elapsed = recording.querySelector<HTMLElement>("[data-time]")!;
  const length = clockTime(Number(recording.dataset.seconds));

  function playFrom(time: number) {
    audio.currentTime = time;
    void audio.play();
  }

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

  button.addEventListener("click", () => {
    if (audio.paused) void audio.play();
    else audio.pause();
  });

  slider.addEventListener("input", () => {
    audio.currentTime = slider.valueAsNumber;
  });
  // Only the pointer clicks a slider, so the arrow keys move through a paused recording without playing it.
  slider.addEventListener("click", () => void audio.play());

  const volume = recording.querySelector<HTMLElement>("[data-volume]")!;
  const volumeSlider = volume.querySelector("input")!;
  volume.hidden = !canSetVolume();
  volumeSlider.addEventListener("input", () => {
    audio.volume = volumeSlider.valueAsNumber;
  });

  for (const moment of document.querySelectorAll<HTMLElement>(
    "[data-play-from]",
  )) {
    moment.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      playFrom(Number(moment.dataset.playFrom));
      // The list of moments is below the player, often too far to see both.
      recording.scrollIntoView({
        block: "nearest",
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
    });
  }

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

document.addEventListener("astro:page-load", () => {
  document
    .querySelectorAll<HTMLElement>("[data-recording]")
    .forEach(startPlayer);
});
