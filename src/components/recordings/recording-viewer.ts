/** Opens a recording in its viewer, from its page or from its address, and keeps the two in step. */
import { openFullScreen } from "@/components/common/viewer/open-full-screen";
import {
  addViewerStep,
  leaveViewerSteps,
} from "@/components/common/viewer/viewer-history";
import { VIEWS, type Angles } from "./landscape/camera";
import { frequencyFilter } from "./landscape/frequency-filter";
import { ALL_FREQUENCIES, isAllFrequencies } from "./landscape/frequency-range";
import type { startLandscape } from "./landscape/landscape";
import { isRecordingAddress, listeningIn } from "./landscape/recording-address";
import { openedFromPage } from "./opened-from-page";
import { startPlayer } from "./player";
import { addressInStep } from "./viewer-address";

type Landscape = Awaited<ReturnType<typeof startLandscape>>;

function setUp(viewer: HTMLDialogElement, leavingPage: AbortSignal) {
  const audio = viewer.querySelector("audio")!;
  const allFrequencies = viewer.querySelector<HTMLElement>(
    "[data-all-frequencies]",
  )!;
  const filterTo = frequencyFilter(audio);
  startPlayer(viewer, audio);

  let frequencies = ALL_FREQUENCIES;
  let angles: Angles = VIEWS.front;
  let landscape: Landscape;
  let loading = false;

  const address = addressInStep(() => ({
    frequencies,
    angles,
    // While it plays the time keeps changing, so only a stopped one counts.
    at:
      audio.paused && !audio.ended && audio.currentTime > 0
        ? audio.currentTime
        : undefined,
  }));

  const choices = {
    get angles() {
      return angles;
    },
    get frequencies() {
      return frequencies;
    },
    turnTo(next: typeof angles) {
      angles = next;
      landscape?.changed();
      address.changed();
    },
    hearOnly(next: typeof frequencies) {
      frequencies = next;
      filterTo(next);
      allFrequencies.setAttribute(
        "aria-disabled",
        String(isAllFrequencies(next)),
      );
      landscape?.changed();
      address.changed();
    },
  };

  // The landscape's code loads only once a viewer opens. If that fails, opening
  // the viewer again tries once more.
  async function loadLandscape() {
    if (landscape || loading) return;
    loading = true;
    try {
      const { startLandscape } = await import("./landscape/landscape");
      landscape = await startLandscape(viewer, audio, choices);
    } catch (error) {
      console.error(error);
    }
    loading = false;
    viewer.toggleAttribute("data-flat", !landscape);
    landscape?.open();
    landscape?.changed();
  }

  /** Shows and plays what an address asks for. The sound has to start within the reader's tap, before anything loads, or browsers may block it. */
  function open(hash: string, { playing }: { playing: boolean }) {
    const { angles, frequencies, at } = listeningIn(hash);
    address.known = hash;
    if (!viewer.open) {
      openFullScreen(viewer);
      viewer.querySelector<HTMLElement>("[data-play]")!.focus();
    }
    choices.turnTo(angles);
    choices.hearOnly(frequencies);
    if (at !== undefined) audio.currentTime = at;
    if (playing) void audio.play();
    landscape?.open();
    void loadLandscape();
  }

  function followAddress() {
    const { hash } = location;
    if (!isRecordingAddress(hash)) viewer.close();
    // Astro reports the viewer's own steps too, once they're in the history.
    else if (!viewer.open || hash !== address.known)
      open(hash, { playing: false });
  }

  for (const event of ["play", "pause", "seeked"])
    audio.addEventListener(event, () => viewer.open && address.changed());
  viewer.addEventListener("close", () => {
    // Browsers report closing a moment late, when it may be open again.
    if (viewer.open) return;
    audio.pause();
    address.stop();
    if (isRecordingAddress(location.hash)) leaveViewerSteps(isRecordingAddress);
  });
  viewer
    .querySelector("[data-close]")!
    .addEventListener("click", () => viewer.close());
  allFrequencies.addEventListener("click", () =>
    choices.hearOnly(ALL_FREQUENCIES),
  );

  for (const moment of viewer.querySelectorAll<HTMLElement>(
    "[data-play-from]",
  )) {
    const at = Number(moment.dataset.playFrom);
    moment.addEventListener("click", () => {
      // A reader who chooses a moment means to hear it.
      if (landscape?.leavesOut(at)) choices.hearOnly(ALL_FREQUENCIES);
      audio.currentTime = at;
      void audio.play();
    });
  }

  openedFromPage(viewer, (hash, how) => {
    open(hash, how);
    addViewerStep(hash);
  });
  window.addEventListener("popstate", followAddress, { signal: leavingPage });
  window.addEventListener("hashchange", followAddress, { signal: leavingPage });
  followAddress();
}

document.addEventListener("astro:page-load", () => {
  const leaving = new AbortController();
  document.addEventListener("astro:before-swap", () => leaving.abort(), {
    once: true,
  });
  document
    .querySelectorAll<HTMLDialogElement>("dialog[data-recording-viewer]")
    .forEach((viewer) => setUp(viewer, leaving.signal));
});
