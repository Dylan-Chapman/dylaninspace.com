/** Opens a recording in its viewer, from its page or from its address, and keeps the two in step. */
import { setUpViewers } from "@/components/common/viewer/set-up-viewers";
import { viewerInStep } from "@/components/common/viewer/viewer-in-step";
import { openKeysCard } from "@/components/common/viewer/viewer-keys";
import { heightOfFrequency } from "@/utils/frequency-scale";
import { leaveSlidersOnceMoved } from "./arrow-keys";
import { VIEWS, type Angles } from "./landscape/camera";
import { frequencyFilter } from "./landscape/frequency-filter";
import {
  ALL_FREQUENCIES,
  isAllFrequencies,
  isInRange,
} from "./landscape/frequency-range";
import { landscapeHint } from "./landscape/landscape-hint";
import type { startLandscape } from "./landscape/landscape";
import { landscapeFiles } from "./landscape/landscape-files";
import { isRecordingAddress, listeningIn } from "./landscape/recording-address";
import { openedFromPage } from "./opened-from-page";
import { startPlayer } from "./player";
import { isAtEnd, playOrStartOver } from "./recording-end";
import { addressOnceSettled } from "./viewer-address";

type Landscape = Awaited<ReturnType<typeof startLandscape>>;

function setUp(dialog: HTMLDialogElement, leavingPage: AbortSignal) {
  const audio = dialog.querySelector("audio")!;
  const seconds = Number(dialog.dataset.seconds);
  const allFrequencies = dialog.querySelector<HTMLElement>(
    "[data-all-frequencies]",
  )!;
  const filterTo = frequencyFilter(audio);
  const player = startPlayer(dialog, audio, () => landscape?.playingChanged());
  openKeysCard(dialog);
  leaveSlidersOnceMoved(dialog);
  const markDone = landscapeHint(dialog);

  let frequencies = ALL_FREQUENCIES;
  let angles: Angles = VIEWS.front;
  let landscape: Landscape;
  let starting: Promise<void> | undefined;

  const address = addressOnceSettled(
    () => ({
      frequencies,
      angles,
      // While it plays the time keeps changing, so only a stopped one counts.
      at:
        audio.paused && !isAtEnd(audio, seconds) && audio.currentTime > 0
          ? audio.currentTime
          : undefined,
    }),
    (settled) => viewer.changeAddress(settled),
  );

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

  const { landscape: spectrogram } =
    dialog.querySelector<HTMLElement>("[data-landscape]")!.dataset;
  const loadFiles = landscapeFiles(spectrogram!);
  // Most readers on a recording's page came to hear it, so what the landscape
  // needs loads before they ask. A failure is reported when the viewer opens.
  loadFiles().catch(() => {});
  const nightSky = dialog.querySelector<HTMLImageElement>("[data-night-sky]");
  if (nightSky) nightSky.loading = "eager";

  async function drawLandscape() {
    try {
      const { startLandscape, spectrogram } = await loadFiles();
      landscape = await startLandscape(
        dialog,
        spectrogram,
        audio,
        choices,
        player.isPlayingOrAboutTo,
        markDone,
      );
    } catch (error) {
      console.error(error);
    }
    // If it failed, opening the viewer again tries once more.
    if (!landscape) starting = undefined;
    dialog.toggleAttribute("data-flat", !landscape);
    landscape?.open();
    landscape?.changed();
    await landscape?.firstDrawn;
  }

  const viewer = viewerInStep(
    dialog,
    {
      isAddress: isRecordingAddress,
      onOpen: () => dialog.querySelector<HTMLElement>("[data-play]")!.focus(),
      show(hash) {
        const { angles, frequencies, at } = listeningIn(hash);
        choices.turnTo(angles);
        choices.hearOnly(frequencies);
        if (at !== undefined) audio.currentTime = at;
        landscape?.open();
        starting ??= drawLandscape();
      },
      onClose() {
        player.pause();
        address.stop();
      },
    },
    leavingPage,
  );

  for (const event of ["play", "pause", "seeked"])
    audio.addEventListener(event, () => dialog.open && address.changed());
  allFrequencies.addEventListener("click", () =>
    choices.hearOnly(ALL_FREQUENCIES),
  );

  for (const name of dialog.querySelectorAll<HTMLElement>("[data-play-from]")) {
    const { hertz } = name.closest<HTMLElement>("[data-hertz]")!.dataset;
    const frequency = heightOfFrequency(Number(hertz));
    name.addEventListener("click", () => {
      // A reader who chooses a moment means to hear it.
      if (!isInRange(frequencies, frequency)) choices.hearOnly(ALL_FREQUENCIES);
      audio.currentTime = Number(name.dataset.playFrom);
      void audio.play();
    });
  }

  openedFromPage(dialog, (hash, { playing }) => {
    viewer.goTo(hash);
    if (!playing) return;
    if (landscape || !starting) playOrStartOver(audio, seconds);
    else player.playOnceReady(starting);
    // Now that it's playing, the landscape opens close in.
    landscape?.open();
  });
  viewer.followAddress();
}

setUpViewers("dialog[data-recording-viewer]", setUp);
