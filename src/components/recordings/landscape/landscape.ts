/** Draws a recording as a landscape that moves along with the sound, and lets the reader turn it and choose its frequencies. */
import {
  isRecordingAddress,
  listeningIn,
  type Listening,
} from "../recording-address";
import { scrollToPlayer } from "../scroll-to-player";
import { addressInStep } from "./address-in-step";
import { cameraFor, sizeFor, turnedBy, VIEWS, type Angles } from "./camera";
import { landscapeNames } from "./names";
import { frequencyFilter } from "./frequency-filter";
import { frequencyHandles } from "./frequency-handles";
import {
  ALL_FREQUENCIES,
  isAllFrequencies,
  type FrequencyRange,
} from "./frequency-range";
import { createRenderer, type Moment } from "./renderer";

const RUNNING_SPAN = 9;
const GLIDE_MS = 260;
const LONGEST_FRAME_MS = 100;
const ARRIVED = 0.001;
const RADIANS_PER_PIXEL = 0.006;

const mix = (from: number, to: number, share: number) =>
  from + (to - from) * share;

async function startLandscape(recording: HTMLElement) {
  const audio = recording.querySelector("audio")!;
  const view = recording.querySelector<HTMLElement>("[data-landscape]")!;
  const canvas = view.querySelector("canvas")!;
  const whole = recording.querySelector<HTMLInputElement>("[data-whole]")!;
  const frame = recording.querySelector<HTMLElement>("[data-frame]")!;
  const seconds = Number(recording.dataset.seconds);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const theme = getComputedStyle(view);

  const spectrogram = await loadDrawing(view.dataset.landscape!);
  const render =
    spectrogram &&
    createRenderer(canvas, spectrogram, seconds, {
      ink: theme.color,
      accent: theme.getPropertyValue("--accent"),
    });
  if (!render) {
    recording.toggleAttribute("data-flat", true);
    return;
  }
  const placeNames = landscapeNames(view, spectrogram, seconds);
  const placeHandles = frequencyHandles(view, chooseFrequencies);
  const hearFrequencies = frequencyFilter(audio);
  const allFrequencies = recording.querySelector<HTMLElement>(
    "[data-all-frequencies]",
  )!;

  let frequencies = ALL_FREQUENCIES;
  let goal: Angles = VIEWS.front;
  let angles = goal;
  // From 0, the whole recording, to 1, the last few seconds played.
  let running = 0;
  let drawnAt = 0;
  let frameAsked = false;

  /** Moves toward the view asked for, and says whether there's farther to go. */
  function glide() {
    const now = performance.now();
    const elapsed = Math.min(now - drawnAt, LONGEST_FRAME_MS);
    drawnAt = now;
    const step = reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed / GLIDE_MS);
    const runningGoal = whole.checked ? 0 : 1;
    running = mix(running, runningGoal, step);
    angles = {
      turn: mix(angles.turn, goal.turn, step),
      tilt: mix(angles.tilt, goal.tilt, step),
    };
    const left =
      Math.abs(runningGoal - running) +
      Math.abs(goal.turn - angles.turn) +
      Math.abs(goal.tilt - angles.tilt);
    if (left > ARRIVED) return true;
    running = runningGoal;
    angles = goal;
    return false;
  }

  function momentNow(): Moment {
    const aspect = view.clientWidth / view.clientHeight;
    const size = sizeFor(aspect);
    const closest = Math.min(RUNNING_SPAN, seconds);
    return {
      camera: cameraFor(angles, aspect, size),
      size,
      edge: mix(seconds, audio.currentTime, running),
      span: seconds * (closest / seconds) ** running,
      playing: audio.currentTime,
      running,
      frequencies,
    };
  }

  function draw() {
    frameAsked = false;
    if (!view.isConnected) return;
    const gliding = glide();
    const moment = momentNow();
    render!(moment);
    const settling = placeNames(moment, !reducedMotion.matches);
    placeHandles(moment, angles.turn);
    const start = Math.max(0, moment.edge - moment.span);
    frame.style.left = `${(start / seconds) * 100}%`;
    frame.style.width = `${((moment.edge - start) / seconds) * 100}%`;
    frame.style.top = `${(1 - frequencies.high) * 100}%`;
    frame.style.bottom = `${frequencies.low * 100}%`;
    if (gliding || settling || !audio.paused) drawSoon();
  }

  function drawSoon() {
    if (frameAsked) return;
    frameAsked = true;
    requestAnimationFrame(draw);
  }

  // Playing closes in on the last few seconds, unless the reader has chosen
  // how much to see. Standing still suits a reader who prefers less motion.
  let chosen = reducedMotion.matches;
  // A browser can bring back the box's old state when the page is reloaded.
  whole.checked = true;
  whole.addEventListener("change", () => {
    chosen = true;
    drawSoon();
  });
  audio.addEventListener("play", () => {
    if (!chosen) whole.checked = false;
    drawSoon();
  });
  audio.addEventListener("ended", () => {
    if (!chosen) whole.checked = true;
    drawSoon();
  });
  audio.addEventListener("seeking", drawSoon);

  const address = addressInStep(
    () => ({
      frequencies,
      angles: goal,
      // While it plays the time keeps changing, so only a stopped one counts.
      at: audio.paused && !audio.ended ? audio.currentTime : undefined,
    }),
    show,
  );

  function chooseFrequencies(next: FrequencyRange) {
    frequencies = next;
    allFrequencies.setAttribute("aria-pressed", String(isAllFrequencies(next)));
    hearFrequencies(next);
    address.changed();
    drawSoon();
  }
  allFrequencies.addEventListener("click", () =>
    chooseFrequencies(ALL_FREQUENCIES),
  );

  const viewButtons = [
    ...recording.querySelectorAll<HTMLElement>("[data-view]"),
  ].map((button) => ({
    button,
    angles: VIEWS[button.dataset.view as keyof typeof VIEWS],
  }));

  /** Turns to these angles, and marks the button for them if they have one. */
  function lookFrom(next: Angles) {
    goal = next;
    for (const { button, angles } of viewButtons) {
      button.setAttribute("aria-pressed", String(angles === goal));
    }
    address.changed();
    drawSoon();
  }

  for (const { button, angles } of viewButtons) {
    button.addEventListener("click", () => lookFrom(angles));
  }
  view.addEventListener("pointerdown", (event) => {
    if (event.button === 0) view.setPointerCapture(event.pointerId);
  });
  view.addEventListener("pointermove", (event) => {
    if (!view.hasPointerCapture(event.pointerId)) return;
    if (!event.movementX && !event.movementY) return;
    lookFrom(
      turnedBy(goal, {
        turn: -event.movementX * RADIANS_PER_PIXEL,
        tilt: event.movementY * RADIANS_PER_PIXEL,
      }),
    );
  });

  function show({ frequencies, angles, at }: Listening) {
    chooseFrequencies(frequencies);
    lookFrom(angles);
    if (at === undefined) return;
    audio.currentTime = at;
    if (!chosen) whole.checked = false;
  }

  for (const event of ["play", "pause", "seeked"])
    audio.addEventListener(event, () => address.changed());
  if (isRecordingAddress(location.hash)) address.follow(location.hash);

  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    "a[data-recording-link]",
  )) {
    link.href = link.dataset.recordingLink!;
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      // The browser still goes to the address, so Back returns to the text.
      address.follow(link.hash);
      const { frequencies, at } = listeningIn(link.hash);
      if (at !== undefined || !isAllFrequencies(frequencies)) void audio.play();
      scrollToPlayer(recording);
    });
  }

  new ResizeObserver(drawSoon).observe(view);
  // The recording may have started while the drawing loaded.
  if (!audio.paused && !chosen) whole.checked = false;
}

/** The spectrogram, or nothing if it can't be loaded. */
async function loadDrawing(src: string) {
  try {
    const file = await fetch(src);
    return await createImageBitmap(await file.blob());
  } catch {
    return undefined;
  }
}

document.addEventListener("astro:page-load", () => {
  document
    .querySelectorAll<HTMLElement>("[data-recording]")
    .forEach((recording) => void startLandscape(recording));
});
