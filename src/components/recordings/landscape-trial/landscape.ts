/** Moves the landscape along with the sound, and lets the reader turn it. */
import { cameraFor, onScreen, type Angles, type HalfSize } from "./camera";
import { createRenderer } from "./renderer";

const RUNNING_SPAN = 9;
const HEIGHT = 0.8;
const HALF_LENGTH = 1.7;
const GLIDE_MS = 260;
const LONGEST_FRAME_MS = 100;
const RADIANS_PER_PIXEL = 0.006;
const OVERHEAD = Math.PI / 2;
const LOWEST_TILT = 0.12;

const VIEWS: Record<string, Angles> = {
  front: { turn: 0, tilt: 0.38 },
  side: { turn: -OVERHEAD, tilt: 0.42 },
  // Time runs left to right and pitch upward, as in the flat spectrogram.
  above: { turn: -OVERHEAD, tilt: OVERHEAD },
};

const mix = (from: number, to: number, share: number) =>
  from + (to - from) * share;

async function startLandscape(recording: HTMLElement) {
  const audio = recording.querySelector("audio")!;
  const view = recording.querySelector<HTMLElement>("[data-landscape]")!;
  const canvas = view.querySelector("canvas")!;
  const whole = recording.querySelector<HTMLInputElement>("[data-whole]")!;
  const names = [...view.querySelectorAll<HTMLElement>("[data-at]")];
  const ends = [...view.querySelectorAll<HTMLElement>("[data-pitch]")];
  const seconds = Number(recording.dataset.seconds);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const file = await fetch(view.dataset.landscape!);
  const spectrogram = await createImageBitmap(await file.blob());
  const render = createRenderer(canvas, spectrogram, seconds);
  if (!render) {
    view.textContent = "This browser can’t show the landscape.";
    return;
  }
  const peaks = names.map((name) =>
    peakAfter(spectrogram, seconds, Number(name.dataset.at)),
  );

  const goal: Angles = { ...VIEWS.front };
  const angles: Angles = { ...goal };
  // From 0, the whole recording, to 1, the last few seconds played.
  let running = 0;
  let drawnAt = 0;
  let frameAsked = false;

  function draw() {
    frameAsked = false;
    if (!view.isConnected) return;
    const now = performance.now();
    const elapsed = Math.min(now - drawnAt, LONGEST_FRAME_MS);
    drawnAt = now;
    const step = reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed / GLIDE_MS);
    const runningGoal = whole.checked ? 0 : 1;
    running = mix(running, runningGoal, step);
    angles.turn = mix(angles.turn, goal.turn, step);
    angles.tilt = mix(angles.tilt, goal.tilt, step);
    const left =
      Math.abs(runningGoal - running) +
      Math.abs(goal.turn - angles.turn) +
      Math.abs(goal.tilt - angles.tilt);
    if (left < 0.001) running = runningGoal;

    const aspect = view.clientWidth / view.clientHeight;
    const size: HalfSize = [
      Math.min(3.6, Math.max(1.1, aspect * 1.2)),
      HEIGHT,
      HALF_LENGTH,
    ];
    const camera = cameraFor(angles, aspect, size);
    const span =
      seconds * (Math.min(RUNNING_SPAN, seconds) / seconds) ** running;
    const edge = mix(seconds, audio.currentTime, running);
    const theme = getComputedStyle(view);
    render!(
      {
        camera,
        size,
        edge,
        span,
        playing: audio.currentTime,
        running,
      },
      hexOf(theme.color),
      theme.getPropertyValue("--color-clay-400").trim(),
    );

    const place = (element: HTMLElement, x: number, y: number, z: number) => {
      const at = onScreen(camera, [x * size[0], y * size[1], z * size[2]]);
      element.style.left = `${at.left * 100}%`;
      element.style.top = `${at.top * 100}%`;
    };
    names.forEach((name, i) => {
      const age = (edge - Number(name.dataset.at)) / span;
      place(name, peaks[i].pitch * 2 - 1, peaks[i].height, 1 - 2 * age);
      const fading = running * Math.max(0, (age - 0.6) / 0.3);
      name.style.opacity =
        age < 0 || age > 1 ? "0" : String(Math.max(0, 1 - fading));
    });
    hideOverlaps(names);
    ends.forEach((end) => place(end, Number(end.dataset.pitch), 0, 1.06));
    // Seen from the front, the high end's label stops where the edge does. Seen
    // from the side, it starts there, clear of the drawing.
    const facing = Math.max(0, Math.cos(angles.turn));
    ends[1].style.translate = `${-100 * facing}%`;

    if (left >= 0.001 || !audio.paused) drawSoon();
  }

  function drawSoon() {
    if (frameAsked) return;
    frameAsked = true;
    requestAnimationFrame(draw);
  }

  function showWhole(on: boolean) {
    whole.checked = on;
    drawSoon();
  }

  audio.addEventListener("play", () => {
    if (audio.currentTime < 0.1) whole.checked = false;
    drawSoon();
  });
  audio.addEventListener("seeking", drawSoon);
  audio.addEventListener("ended", () => showWhole(true));
  whole.addEventListener("change", drawSoon);
  recording.querySelectorAll<HTMLElement>("[data-view]").forEach((button) =>
    button.addEventListener("click", () => {
      Object.assign(goal, VIEWS[button.dataset.view!]);
      drawSoon();
    }),
  );

  view.addEventListener("pointerdown", (event) => {
    if (event.button === 0) view.setPointerCapture(event.pointerId);
  });
  view.addEventListener("pointermove", (event) => {
    if (!view.hasPointerCapture(event.pointerId)) return;
    goal.turn -= event.movementX * RADIANS_PER_PIXEL;
    goal.tilt = Math.min(
      OVERHEAD,
      Math.max(LOWEST_TILT, goal.tilt + event.movementY * RADIANS_PER_PIXEL),
    );
    drawSoon();
  });

  new ResizeObserver(drawSoon).observe(view);
}

/** The pitch and loudness, from 0 to 1, of the loudest sound just after a time, leaving out the wind at the bottom. */
function peakAfter(spectrogram: ImageBitmap, seconds: number, time: number) {
  const [columns, rows] = [24, 80];
  const pen = new OffscreenCanvas(columns, rows).getContext("2d")!;
  const perSecond = spectrogram.width / seconds;
  pen.drawImage(
    spectrogram,
    time * perSecond,
    0,
    1.2 * perSecond,
    spectrogram.height,
    0,
    0,
    columns,
    rows,
  );
  const { data } = pen.getImageData(0, 0, columns, rows);
  let most = 0;
  let row = 0;
  for (let i = 0; i < columns * rows * 0.88; i++) {
    if (data[i * 4 + 3] <= most) continue;
    most = data[i * 4 + 3];
    row = Math.floor(i / columns);
  }
  return { pitch: 1 - row / rows, height: (most / 255) ** 1.3 };
}

/** Hides each name that would print over a later one. */
function hideOverlaps(names: HTMLElement[]) {
  const shown: DOMRect[] = [];
  for (const name of names.toReversed()) {
    if (name.style.opacity === "0") continue;
    const box = name.getBoundingClientRect();
    const covered = shown.some(
      (other) =>
        box.left < other.right &&
        box.right > other.left &&
        box.top < other.bottom &&
        box.bottom > other.top,
    );
    if (covered) name.style.opacity = "0";
    else shown.push(box);
  }
}

/** A computed color, such as rgb(238, 227, 208), written as #eee3d0. */
const hexOf = (color: string) =>
  "#" +
  color
    .match(/\d+/g)!
    .slice(0, 3)
    .map((part) => Number(part).toString(16).padStart(2, "0"))
    .join("");

document.addEventListener("astro:page-load", () => {
  document
    .querySelectorAll<HTMLElement>("[data-recording]")
    .forEach((recording) => void startLandscape(recording));
});
