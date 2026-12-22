/** Draws a recording as a landscape that moves along with the sound, and lets the reader turn it and choose its frequencies. */
import { addressInStep } from "./address-in-step";
import { cameraFor, closestTo, sizeFor, VIEWS } from "./camera";
import { followLinks } from "./follow-links";
import { frequencyFilter } from "./frequency-filter";
import { frequencyHandles } from "./frequency-handles";
import {
  ALL_FREQUENCIES,
  isAllFrequencies,
  isInRange,
  type FrequencyRange,
} from "./frequency-range";
import { glided, glideShare, mix, type Pose } from "./glide";
import { readLoudness } from "./loudness";
import { landscapeNames } from "./names";
import type { Listening } from "./recording-address";
import { createRenderer, type Moment } from "./renderer";
import { viewChoice } from "./view-choice";
import { wholeSwitch } from "./whole-switch";

const RUNNING_SPAN = 9;
const GLIDE_MS = 260;
const NAME_GLIDE_MS = 130;
const LONGEST_FRAME_MS = 100;

async function startLandscape(recording: HTMLElement) {
  const view = recording.querySelector<HTMLElement>("[data-landscape]")!;
  const seconds = Number(recording.dataset.seconds);
  const theme = getComputedStyle(view);

  const spectrogram = await loadDrawing(view.dataset.landscape!);
  const loudness = spectrogram && readLoudness(spectrogram, seconds);
  const render =
    loudness &&
    rendererFor(view.querySelector("canvas")!, loudness, seconds, {
      ink: theme.color,
      accent: theme.getPropertyValue("--accent"),
    });
  if (!render) {
    recording.toggleAttribute("data-flat", true);
    return;
  }

  const audio = recording.querySelector("audio")!;
  const frame = recording.querySelector<HTMLElement>("[data-frame]")!;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const drawSoon = drawnWhileInView(recording, draw);
  const names = landscapeNames(view, loudness);
  const placeHandles = frequencyHandles(view, chooseFrequencies);
  const hearFrequencies = frequencyFilter(audio);
  const whole = wholeSwitch(recording, audio, reducedMotion.matches, drawSoon);

  let frequencies = ALL_FREQUENCIES;
  let goal = VIEWS.front;
  let pose: Pose = { angles: goal, running: 0 };
  let drawnAt = 0;

  function momentNow(): Moment {
    const { angles, running } = pose;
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

  /** Draws the landscape as it is now, and says whether it's still moving. */
  function draw() {
    const now = performance.now();
    const elapsed = reducedMotion.matches
      ? Infinity
      : Math.min(now - drawnAt, LONGEST_FRAME_MS);
    drawnAt = now;
    const wanted = { angles: goal, running: whole.showsWhole ? 0 : 1 };
    pose = glided(pose, wanted, glideShare(elapsed, GLIDE_MS));

    const moment = momentNow();
    render!(moment);
    const settling = names.place(moment, glideShare(elapsed, NAME_GLIDE_MS));
    placeHandles(moment, pose.angles.turn);
    placeFrame(frame, moment, seconds);
    view.toggleAttribute("data-drawn", true);
    return pose !== wanted || settling || !audio.paused;
  }

  const address = addressInStep(
    () => ({
      frequencies,
      angles: goal,
      // While it plays the time keeps changing, so only a stopped one counts.
      at:
        audio.paused && !audio.ended && audio.currentTime > 0
          ? audio.currentTime
          : undefined,
    }),
    show,
  );

  const lookFrom = viewChoice(recording, view, (next) => {
    goal = next;
    pose = { ...pose, angles: closestTo(goal, pose.angles) };
    address.changed();
    drawSoon();
  });

  const allFrequencies = recording.querySelector<HTMLElement>(
    "[data-all-frequencies]",
  )!;
  function chooseFrequencies(next: FrequencyRange) {
    frequencies = next;
    allFrequencies.hidden = isAllFrequencies(next);
    hearFrequencies(next);
    address.changed();
    drawSoon();
  }
  allFrequencies.addEventListener("click", () => {
    // The button is about to hide, which would lose the keyboard's place.
    view.querySelector("input")!.focus({ preventScroll: true });
    chooseFrequencies(ALL_FREQUENCIES);
  });

  function show({ frequencies, angles, at }: Listening) {
    chooseFrequencies(frequencies);
    lookFrom(angles);
    if (at === undefined) return;
    audio.currentTime = at;
    // Nothing has been played at the start, so closing in would show nothing.
    if (at > 0) whole.closeIn();
  }

  audio.addEventListener("seeking", drawSoon);
  for (const event of ["play", "pause", "seeked"])
    audio.addEventListener(event, () => address.changed());
  address.start();
  followLinks(recording, audio, address.follow);
  for (const moment of document.querySelectorAll<HTMLElement>(
    "[data-play-from]",
  )) {
    moment.addEventListener("click", () => {
      // A reader who chooses a moment means to hear it.
      const frequency = names.frequencyAt(Number(moment.dataset.playFrom));
      if (frequency !== undefined && !isInRange(frequencies, frequency))
        chooseFrequencies(ALL_FREQUENCIES);
    });
  }
  new ResizeObserver(drawSoon).observe(view);
}

/**
 * Returns how to ask for a drawing in the next frame. It goes on drawing for
 * as long as `draw` says there's more, but only while the player can be seen.
 */
function drawnWhileInView(recording: HTMLElement, draw: () => boolean) {
  let inView = false;
  let asked = false;
  function drawSoon() {
    if (asked || !inView) return;
    asked = true;
    requestAnimationFrame(() => {
      asked = false;
      if (recording.isConnected && draw()) drawSoon();
    });
  }
  new IntersectionObserver((entries) => {
    inView = entries.at(-1)!.isIntersecting;
    drawSoon();
  }).observe(recording);
  return drawSoon;
}

/** Puts the frame on the small drawing around the part the landscape shows. */
function placeFrame(
  frame: HTMLElement,
  { edge, span, frequencies }: Moment,
  seconds: number,
) {
  const start = Math.max(0, edge - span);
  frame.style.left = `${(start / seconds) * 100}%`;
  frame.style.width = `${((edge - start) / seconds) * 100}%`;
  frame.style.top = `${(1 - frequencies.high) * 100}%`;
  frame.style.bottom = `${frequencies.low * 100}%`;
}

/** How to draw the landscape, or nothing if the browser can't. */
function rendererFor(...drawing: Parameters<typeof createRenderer>) {
  try {
    return createRenderer(...drawing);
  } catch (error) {
    console.error(error);
    return undefined;
  }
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
