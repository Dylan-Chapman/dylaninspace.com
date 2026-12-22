/** Moves a line across a recording's spectrogram as it plays, and plays from the moment or the point the reader chooses. */

function startPlayer(recording: HTMLElement) {
  const audio = recording.querySelector("audio")!;
  const drawing = recording.querySelector<HTMLElement>("[data-spectrogram]")!;
  const playhead = recording.querySelector<HTMLElement>("[data-playhead]")!;
  const hint = recording.querySelector<HTMLElement>("[data-spectrogram-hint]")!;
  const seconds = Number(recording.dataset.seconds);

  function playFrom(time: number) {
    audio.currentTime = time;
    void audio.play();
  }

  function movePlayhead() {
    playhead.hidden = false;
    playhead.style.left = `${Math.min(1, audio.currentTime / seconds) * 100}%`;
  }

  // The browser reports the time only a few times a second, too seldom for the line to move smoothly.
  function followPlaying() {
    movePlayhead();
    if (!audio.paused && audio.isConnected) {
      requestAnimationFrame(followPlaying);
    }
  }

  audio.addEventListener("play", followPlaying);
  audio.addEventListener("seeking", movePlayhead);

  drawing.classList.add("cursor-pointer");
  hint.hidden = false;
  drawing.addEventListener("click", ({ clientX }) => {
    const { left, width } = drawing.getBoundingClientRect();
    playFrom(((clientX - left) / width) * seconds);
  });

  for (const moment of recording.querySelectorAll<HTMLElement>(
    "[data-play-from]",
  )) {
    moment.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      playFrom(Number(moment.dataset.playFrom));
    });
  }
}

document.addEventListener("astro:page-load", () => {
  document
    .querySelectorAll<HTMLElement>("[data-recording]")
    .forEach(startPlayer);
});
