/** Lets the reader move through a recording, on its timeline or with the arrow keys. */
import { isForViewer } from "./arrow-keys";
import { isAtEnd } from "./recording-end";

const SECONDS_PER_KEY = 5;
const KEYS: Record<string, number> = {
  ArrowLeft: -SECONDS_PER_KEY,
  ArrowRight: SECONDS_PER_KEY,
};

// A hand moves the mouse a little as it clicks.
const PIXELS_BEFORE_DRAG = 4;

/**
 * A click plays from where it is. A drag is silent, and afterwards the
 * recording is paused or playing as it was before, so a reader can look
 * through a paused one.
 */
export function followTimeline(
  viewer: HTMLElement,
  slider: HTMLInputElement,
  audio: HTMLAudioElement,
) {
  let press: { x: number; dragged: boolean; resumes: boolean } | undefined;

  slider.addEventListener("input", () => {
    audio.currentTime = slider.valueAsNumber;
  });

  slider.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    slider.setPointerCapture(event.pointerId);
    press = { x: event.clientX, dragged: false, resumes: false };
  });
  slider.addEventListener("pointermove", ({ buttons, clientX }) => {
    // After a click, the mouse can go on moving over the timeline. Checking for
    // pointer capture wouldn't do, since the browser's own slider takes it.
    if (buttons === 0) return;
    if (!press || press.dragged) return;
    if (Math.abs(clientX - press.x) < PIXELS_BEFORE_DRAG) return;
    press.dragged = true;
    press.resumes = !audio.paused;
    audio.pause();
  });
  slider.addEventListener("lostpointercapture", () => {
    // Closing the viewer ends a drag too. Playing at the end would start over.
    const canResume =
      slider.checkVisibility() && !isAtEnd(audio, Number(slider.max));
    if (press?.resumes && canResume) void audio.play();
    if (press) press.resumes = false;
  });
  slider.addEventListener("click", () => {
    if (!press?.dragged) void audio.play();
  });

  viewer.addEventListener("keydown", (event) => {
    const step = KEYS[event.key];
    if (!step || event.shiftKey || !isForViewer(event)) return;
    event.preventDefault();
    const time = audio.currentTime + step;
    audio.currentTime = Math.min(Number(slider.max), Math.max(0, time));
  });
}
