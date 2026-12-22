/** Opens a recording in its viewer, from its page or from its address, and keeps the two in step. */
import { openFullScreen } from "@/components/common/viewer/open-full-screen";
import { isPlainClick } from "@/components/common/viewer/plain-click";
import {
  addViewerStep,
  leaveViewerSteps,
} from "@/components/common/viewer/viewer-history";
import { VIEWS } from "./landscape/camera";
import { frequencyFilter } from "./landscape/frequency-filter";
import { ALL_FREQUENCIES, isAllFrequencies } from "./landscape/frequency-range";
import type { startLandscape } from "./landscape/landscape";
import {
  isRecordingAddress,
  listeningIn,
  PLAIN_ADDRESS,
  recordingAddress,
} from "./landscape/recording-address";
import { startPlayer } from "./player";
import { addressInStep } from "./viewer-address";

type Landscape = Awaited<ReturnType<typeof startLandscape>>;

const AS_OPENED = { frequencies: ALL_FREQUENCIES, angles: VIEWS.front };

function setUp(viewer: HTMLDialogElement, leavingPage: AbortSignal) {
  const audio = viewer.querySelector("audio")!;
  const allFrequencies = viewer.querySelector<HTMLElement>(
    "[data-all-frequencies]",
  )!;
  const filterTo = frequencyFilter(audio);
  startPlayer(viewer, audio);

  let { frequencies, angles } = AS_OPENED;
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

  // The landscape's code loads only once a viewer opens.
  async function loadLandscape() {
    if (loading) return;
    loading = true;
    try {
      const { startLandscape } = await import("./landscape/landscape");
      landscape = await startLandscape(viewer, audio, choices);
    } catch (error) {
      console.error(error);
    }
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

  function openFromPage(hash: string, { playing } = { playing: true }) {
    open(hash, { playing });
    addViewerStep(hash);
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

  document
    .querySelector("[data-recording-open]")!
    .addEventListener("click", () => openFromPage(PLAIN_ADDRESS));
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    "a[data-recording-link]",
  )) {
    link.href = link.dataset.recordingLink!;
    link.addEventListener("click", (event) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      const { frequencies, at } = listeningIn(link.hash);
      const onlyTurns = at === undefined && isAllFrequencies(frequencies);
      openFromPage(link.hash, { playing: !onlyTurns });
    });
  }
  for (const moment of document.querySelectorAll<HTMLElement>(
    "[data-play-from]",
  )) {
    const at = Number(moment.dataset.playFrom);
    moment.addEventListener("click", (event) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      if (!viewer.contains(moment)) {
        openFromPage(recordingAddress({ ...AS_OPENED, at }));
        return;
      }
      // A reader who chooses a moment means to hear it.
      if (landscape?.leavesOut(at)) choices.hearOnly(ALL_FREQUENCIES);
      audio.currentTime = at;
      void audio.play();
    });
  }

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
