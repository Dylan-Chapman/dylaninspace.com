/** Moves the close view of a recording's spectrogram along with the sound, and lets the reader drag it to look elsewhere. */
import {
  glide,
  pixelsPerSecond,
  startFollowing,
  startWithin,
} from "@/utils/close-view";

// A pointer that moves less than this is choosing a point, not dragging.
const DRAG_STARTS = 5;
// After a pause between frames, the view glides on rather than jumping.
const LONGEST_FRAME_MS = 100;

async function startCloseView(recording: HTMLElement) {
  const audio = recording.querySelector("audio")!;
  const view = recording.querySelector<HTMLElement>("[data-close-view]")!;
  const canvas = view.querySelector("canvas")!;
  const marks = view.querySelector<HTMLElement>("[data-marks]")!;
  const line = view.querySelector<HTMLElement>("[data-line]")!;
  const frame = recording.querySelector<HTMLElement>("[data-frame]")!;
  const seconds = Number(recording.dataset.seconds);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  let drawing: ImageBitmap | undefined;
  let start = 0;
  let following = true;
  let drawnAt = 0;
  let frameAsked = false;

  const scale = () => pixelsPerSecond(view.clientWidth, seconds);
  const span = () => view.clientWidth / scale();

  /** Moves toward the line, and says whether there's farther to go. */
  function follow(elapsedMs: number) {
    const time = audio.currentTime;
    if (reducedMotion.matches) {
      const inView = time >= start && time <= start + span();
      if (!inView) start = startWithin(time, span(), seconds);
      return false;
    }
    const goal = startFollowing(time, span(), seconds);
    start = glide(start, goal, elapsedMs);
    return start !== goal;
  }

  function draw() {
    frameAsked = false;
    if (!view.isConnected) return;
    const now = performance.now();
    const moving =
      following && follow(Math.min(now - drawnAt, LONGEST_FRAME_MS));
    drawnAt = now;

    if (drawing) drawPart(canvas, drawing, start / seconds, span() / seconds);
    marks.style.setProperty("--second", `${scale()}px`);
    marks.style.transform = `translateX(${-start * scale()}px)`;
    line.style.setProperty("--at", String(audio.currentTime));
    frame.style.left = `${(start / seconds) * 100}%`;
    frame.style.width = `${(span() / seconds) * 100}%`;

    if (moving || !audio.paused) drawSoon();
  }

  function drawSoon() {
    if (frameAsked) return;
    frameAsked = true;
    requestAnimationFrame(draw);
  }

  function followAgain() {
    following = true;
    drawSoon();
  }

  function lookAt(time: number) {
    following = false;
    start = startWithin(time, span(), seconds);
    drawSoon();
  }

  audio.addEventListener("play", followAgain);
  audio.addEventListener("seeking", followAgain);

  let held: { x: number; start: number; dragged: boolean } | undefined;
  view.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    held = { x: event.clientX, start, dragged: false };
    view.setPointerCapture(event.pointerId);
  });
  view.addEventListener("pointermove", (event) => {
    if (!held) return;
    const moved = event.clientX - held.x;
    held.dragged ||= Math.abs(moved) > DRAG_STARTS;
    if (held.dragged) lookAt(held.start - moved / scale());
  });
  view.addEventListener("pointerup", (event) => {
    if (held && !held.dragged) {
      const across = event.clientX - view.getBoundingClientRect().left;
      audio.currentTime = start + across / scale();
      void audio.play();
    }
    held = undefined;
  });
  view.addEventListener("pointercancel", () => (held = undefined));
  view.addEventListener(
    "wheel",
    (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      // Otherwise swiping sideways goes back a page in some browsers.
      event.preventDefault();
      lookAt(start + event.deltaX / scale());
    },
    { passive: false },
  );

  new ResizeObserver(drawSoon).observe(view);

  // Decoded once, since an image this wide is too slow to decode for every frame.
  const file = await fetch(view.dataset.closeView!);
  drawing = await createImageBitmap(await file.blob());
  drawSoon();
}

/** Draws a part of the spectrogram, given as shares of its width, in the canvas's text color. */
function drawPart(
  canvas: HTMLCanvasElement,
  drawing: ImageBitmap,
  from: number,
  share: number,
) {
  const width = Math.round(canvas.clientWidth * devicePixelRatio);
  const height = Math.round(canvas.clientHeight * devicePixelRatio);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const pen = canvas.getContext("2d")!;
  pen.globalCompositeOperation = "copy";
  pen.drawImage(
    drawing,
    from * drawing.width,
    0,
    share * drawing.width,
    drawing.height,
    0,
    0,
    width,
    height,
  );
  pen.globalCompositeOperation = "source-in";
  pen.fillStyle = getComputedStyle(canvas).color;
  pen.fillRect(0, 0, width, height);
}

document.addEventListener("astro:page-load", () => {
  document
    .querySelectorAll<HTMLElement>("[data-recording]")
    .forEach((recording) => void startCloseView(recording));
});
