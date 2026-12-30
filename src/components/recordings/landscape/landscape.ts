/** Draws a recording as a landscape that moves along with the sound, and lets the reader turn it and choose its frequencies. */
import type { SkyName } from "@/utils/recording-skies";
import {
  cameraFor,
  closestTo,
  isStraightOn,
  pullBackNeeded,
  roomIn,
  sizeFor,
  VIEWS,
  type Angles,
} from "./camera";
import { isAtEnd } from "../recording-end";
import { frequencyHandles } from "./frequency-handles";
import type { FrequencyRange } from "./frequency-range";
import { glided, glideShare, mix } from "./glide";
import { readLoudness } from "./loudness";
import type { LandscapeAction } from "./landscape-hint";
import { lightUnder } from "./light";
import { ARRIVAL_SECONDS, landscapeNames } from "./names";
import { createRenderer, type Moment } from "./renderer";
import { heardAge } from "./rise";
import { roomToTurn } from "./room-to-turn";
import { smoothClock } from "./smooth-clock";
import { roundedLoudness } from "./sound-grid";
import { sprung, type Spring } from "./spring";
import { timeShown } from "./time-shown";
import { viewChoice } from "./view-choice";
import { wholeSwitch } from "./whole-switch";

// From the whole recording to the last few seconds played.
const WHOLE: Spring = { at: 0, speed: 0 };
const CLOSE: Spring = { at: 1, speed: 0 };
const TURN_GLIDE_MS = 260;
const NAME_GLIDE_MS = 260;
const LONGEST_FRAME_MS = 100;
// After a rest, the time since the last frame would skip the start of a move.
const FIRST_FRAME_MS = 16;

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
  spectrogram: Blob,
  audio: HTMLAudioElement,
  choices: Choices,
  /** Whether the sound is playing, or waiting for the landscape to play. */
  isPlaying: () => boolean,
  /** Told what the reader does, so the hint can leave it out. */
  markDone: (action: LandscapeAction) => void,
) {
  const view = viewer.querySelector<HTMLElement>("[data-landscape]")!;
  const seconds = Number(viewer.dataset.seconds);

  const loudness = readLoudness(await createImageBitmap(spectrogram), seconds);
  const rounded = roundedLoudness(loudness);
  const render = rendererFor(
    view.querySelector("canvas")!,
    rounded,
    seconds,
    lightUnder(view.dataset.sky as SkyName | undefined),
    getComputedStyle(view).getPropertyValue("--accent"),
  );
  if (!render) return undefined;

  const frame = viewer.querySelector<HTMLElement>("[data-frame]")!;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const drawSoon = drawnWhileInView(view, draw);
  const names = landscapeNames(view, { loudness, rounded }, () =>
    viewer.querySelector<HTMLElement>("[data-play]")!.focus(),
  );
  const placeHandles = frequencyHandles(view, (frequencies) => {
    markDone("choose-frequencies");
    choices.hearOnly(frequencies);
  });
  const turnRoom = roomToTurn(drawSoon);
  const markView = viewChoice(
    viewer,
    view,
    () => choices.angles,
    (angles) => {
      markDone("turn-landscape");
      choices.turnTo(angles);
    },
    turnRoom,
  );
  const whole = wholeSwitch(
    viewer,
    audio,
    isPlaying,
    reducedMotion.matches,
    drawSoon,
  );

  const timeAt = smoothClock();
  let angles: Angles = VIEWS.front;
  let zoom = WHOLE;
  let pullBack = 0;
  let drawnAt = 0;
  let resting = true;
  let namesShown = 0;
  let sinceEnd = 0;
  let markDrawn = () => {};
  const firstDrawn = new Promise<void>((resolve) => (markDrawn = resolve));

  function shapeNow() {
    const { clientWidth, clientHeight } = view;
    return {
      aspect: clientWidth / clientHeight,
      room: roomIn(clientHeight, names.any),
    };
  }

  function momentAt(playing: number): Moment {
    const running = zoom.at;
    const { aspect, room } = shapeNow();
    const size = sizeFor(aspect, angles.turn, room, pullBack);
    return {
      angles,
      camera: cameraFor(angles, aspect, room, pullBack),
      size,
      ...timeShown(playing, seconds, running),
      playing,
      running,
      frequencies: choices.frequencies,
    };
  }

  /** Pulls back for the angle being drawn, but turns to the front or the side up close, since pulling back and in again so fast would be dizzying. */
  function makeRoom(elapsed: number) {
    const { aspect, room } = shapeNow();
    const needed = isStraightOn(choices.angles.turn)
      ? 0
      : pullBackNeeded(angles, aspect, room);
    const next = turnRoom.pullBack(needed, elapsed);
    pullBack = next.pullBack;
    return next.hasFartherToGo;
  }

  /** Draws the landscape as it is now, and says whether it's still moving. */
  function draw(now: number) {
    const elapsed = reducedMotion.matches
      ? Infinity
      : Math.min(now - drawnAt, resting ? FIRST_FRAME_MS : LONGEST_FRAME_MS);
    drawnAt = now;
    const goal = whole.showsWhole ? 0 : 1;
    zoom = sprung(zoom, goal, elapsed);
    angles = glided(
      closestTo(choices.angles, angles),
      choices.angles,
      glideShare(elapsed, TURN_GLIDE_MS),
    );
    const makingRoom = makeRoom(elapsed);

    const playing = timeAt(audio.currentTime, now, !audio.paused);
    const moment = momentAt(playing);
    render!(moment);
    // Names would fly past while the landscape closes in or zooms out.
    const isSettled = Math.abs(goal - zoom.at) < 0.05;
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
      heardUntil: playing + sinceEnd,
    });
    placeHandles(moment, angles.turn);
    placeFrame(frame, moment, seconds);
    view.toggleAttribute("data-drawn", true);
    markDrawn();
    // The moment picker draws over the landscape and has to follow it.
    if (import.meta.env.DEV)
      view.dispatchEvent(
        new CustomEvent("landscape-drawn", { detail: moment }),
      );
    const turning = angles !== choices.angles;
    const zooming = zoom.at !== goal || zoom.speed !== 0;
    const moving =
      turning || zooming || makingRoom || fading || settling || arriving;
    resting = !moving && audio.paused;
    return !resting;
  }

  audio.addEventListener("seeking", drawSoon);
  new ResizeObserver(drawSoon).observe(view);

  return {
    firstDrawn,
    /** Starts where the reader is, without zooming there: close in if it's playing, or partway through. */
    open() {
      angles = choices.angles;
      turnRoom.settle();
      makeRoom(Infinity);
      whole.startOver();
      zoom = whole.showsWhole ? WHOLE : CLOSE;
      namesShown = 0;
    },
    playingChanged: whole.update,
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
function drawnWhileInView(view: HTMLElement, draw: (now: number) => boolean) {
  let inView = false;
  let asked = false;
  function drawSoon() {
    if (asked || !inView) return;
    asked = true;
    requestAnimationFrame((now) => {
      asked = false;
      // The viewer may have closed since, and hidden names can't be measured.
      if (view.checkVisibility() && draw(now)) drawSoon();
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
  const end = edge - heardAge(moment) * span;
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
