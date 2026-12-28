/** Draws a recording as a landscape that moves along with the sound, and lets the reader turn it and choose its frequencies. */
import {
  cameraFor,
  closestTo,
  roomIn,
  sizeFor,
  VIEWS,
  type Angles,
} from "./camera";
import { isAtEnd } from "../recording-end";
import { frequencyHandles } from "./frequency-handles";
import type { FrequencyRange } from "./frequency-range";
import { glided, glideShare, mix, type Pose } from "./glide";
import { fadedToward, runsAlongTime } from "./line-direction";
import { loadSpectrogram, readLoudness } from "./loudness";
import type { LandscapeAction } from "./landscape-hint";
import { ARRIVAL_SECONDS, landscapeNames } from "./names";
import { createRenderer, type Moment } from "./renderer";
import { edgeAt, risenAge } from "./rise";
import { viewChoice } from "./view-choice";
import { wholeSwitch } from "./whole-switch";

const RUNNING_SPAN = 9;
const GLIDE_MS = 260;
const NAME_GLIDE_MS = 260;
const LONGEST_FRAME_MS = 100;

/** What the reader has chosen, and how the landscape changes it. */
export interface Choices {
  readonly angles: Angles;
  readonly frequencies: FrequencyRange;
  turnTo: (angles: Angles) => void;
  hearOnly: (frequencies: FrequencyRange) => void;
}

/** Starts the landscape in a recording's viewer, or returns nothing if it can't be drawn. */
export async function startLandscape(
  viewer: HTMLElement,
  audio: HTMLAudioElement,
  choices: Choices,
  /** Told what the reader does, so the hint can leave it out. */
  markDone: (action: LandscapeAction) => void,
) {
  const view = viewer.querySelector<HTMLElement>("[data-landscape]")!;
  const seconds = Number(viewer.dataset.seconds);
  const theme = getComputedStyle(view);

  const spectrogram = await loadSpectrogram(view.dataset.landscape!);
  const loudness = spectrogram && readLoudness(spectrogram, seconds);
  const render =
    loudness &&
    rendererFor(view.querySelector("canvas")!, loudness, seconds, {
      ink: theme.color,
      accent: theme.getPropertyValue("--accent"),
    });
  if (!render) return undefined;

  const frame = viewer.querySelector<HTMLElement>("[data-frame]")!;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const drawSoon = drawnWhileInView(view, draw);
  const names = landscapeNames(view, loudness, () =>
    viewer.querySelector<HTMLElement>("[data-play]")!.focus(),
  );
  const placeHandles = frequencyHandles(view, (frequencies) => {
    markDone("choose-frequencies");
    choices.hearOnly(frequencies);
  });
  const markView = viewChoice(
    viewer,
    view,
    () => choices.angles,
    (angles) => {
      markDone("turn-landscape");
      choices.turnTo(angles);
    },
  );
  const whole = wholeSwitch(viewer, audio, reducedMotion.matches, drawSoon);

  let pose: Pose = { angles: VIEWS.front, running: 0 };
  let linesAlongTime = false;
  let alongTime = 0;
  let drawnAt = 0;
  let namesShown = 0;
  let sinceEnd = 0;

  function momentNow(): Moment {
    const { angles, running } = pose;
    const aspect = view.clientWidth / view.clientHeight;
    const room = roomIn(view.clientHeight, names.any);
    const size = sizeFor(aspect, angles.turn, room);
    const closest = Math.min(RUNNING_SPAN, seconds);
    return {
      camera: cameraFor(angles, aspect, size, room),
      size,
      edge: edgeAt(audio.currentTime, seconds, running),
      span: seconds * (closest / seconds) ** running,
      playing: audio.currentTime,
      running,
      alongTime,
      frequencies: choices.frequencies,
    };
  }

  /** Draws the landscape as it is now, and says whether it's still moving. */
  function draw() {
    const now = performance.now();
    const elapsed = reducedMotion.matches
      ? Infinity
      : Math.min(now - drawnAt, LONGEST_FRAME_MS);
    drawnAt = now;
    const wanted = {
      angles: choices.angles,
      running: whole.showsWhole ? 0 : 1,
    };
    const from = { ...pose, angles: closestTo(wanted.angles, pose.angles) };
    pose = glided(from, wanted, glideShare(elapsed, GLIDE_MS));
    linesAlongTime = runsAlongTime(pose.angles.turn, linesAlongTime);
    alongTime = fadedToward(linesAlongTime, alongTime, elapsed);

    const moment = momentNow();
    render!(moment);
    // Names would fly past while the landscape closes in or zooms out.
    const isSettled = Math.abs(wanted.running - pose.running) < 0.05;
    const wantedShown = isSettled ? 1 : 0;
    const share = glideShare(elapsed, NAME_GLIDE_MS);
    namesShown = mix(namesShown, wantedShown, share);
    const fading = Math.abs(wantedShown - namesShown) > 0.01;
    // The names of the last sounds go on arriving once the recording is over.
    sinceEnd = isAtEnd(audio, seconds)
      ? Math.min(ARRIVAL_SECONDS, sinceEnd + elapsed / 1000)
      : 0;
    const arriving = sinceEnd > 0 && sinceEnd < ARRIVAL_SECONDS;
    const settling = names.place(moment, {
      share,
      shown: namesShown,
      heardUntil: audio.currentTime + sinceEnd,
    });
    placeHandles(moment, pose.angles.turn);
    placeFrame(frame, moment, seconds);
    view.toggleAttribute("data-drawn", true);
    // The moment picker draws over the landscape and has to follow it.
    if (import.meta.env.DEV)
      view.dispatchEvent(
        new CustomEvent("landscape-drawn", { detail: moment }),
      );
    const linesFading = alongTime !== (linesAlongTime ? 1 : 0);
    const moving =
      pose !== wanted || linesFading || fading || settling || arriving;
    return moving || !audio.paused;
  }

  audio.addEventListener("seeking", drawSoon);
  new ResizeObserver(drawSoon).observe(view);

  return {
    /** Starts from the whole recording, as the page's preview shows it. */
    open() {
      pose = { angles: choices.angles, running: 0 };
      linesAlongTime = runsAlongTime(pose.angles.turn, false);
      alongTime = linesAlongTime ? 1 : 0;
      namesShown = 0;
      whole.startOver();
    },
    /** Follows a change in what the reader has chosen. */
    changed() {
      markView();
      drawSoon();
    },
  };
}

/**
 * Returns how to ask for a drawing in the next frame. It goes on drawing for
 * as long as `draw` says there's more, but only while the view can be seen.
 */
function drawnWhileInView(view: HTMLElement, draw: () => boolean) {
  let inView = false;
  let asked = false;
  function drawSoon() {
    if (asked || !inView) return;
    asked = true;
    requestAnimationFrame(() => {
      asked = false;
      // The viewer may have closed since, and the names need measuring.
      if (view.checkVisibility() && draw()) drawSoon();
    });
  }
  new IntersectionObserver((entries) => {
    inView = entries.at(-1)!.isIntersecting;
    drawSoon();
  }).observe(view);
  return drawSoon;
}

/** Puts the frame on the timeline around the part the landscape shows, up to the time being heard. */
function placeFrame(frame: HTMLElement, moment: Moment, seconds: number) {
  const { edge, span, frequencies } = moment;
  const end = edge - risenAge(moment) * span;
  const start = Math.max(0, edge - span);
  frame.style.left = `${(start / seconds) * 100}%`;
  frame.style.width = `${((end - start) / seconds) * 100}%`;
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
