/** Opens a recording's viewer from its page: from the preview, a moment or a link in the text. */
import { isPlainClick } from "@/components/common/viewer/plain-click";
import { VIEWS } from "./landscape/camera";
import { ALL_FREQUENCIES, isAllFrequencies } from "./landscape/frequency-range";
import {
  listeningIn,
  PLAIN_ADDRESS,
  recordingAddress,
} from "./landscape/recording-address";

/** Calls `open` with the viewer's address for what the reader chose, and whether to start playing. */
export function openedFromPage(
  viewer: HTMLElement,
  open: (hash: string, how: { playing: boolean }) => void,
) {
  document
    .querySelector("[data-recording-open]")!
    .addEventListener("click", () => open(PLAIN_ADDRESS, { playing: true }));

  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    "a[data-recording-link]",
  )) {
    link.href = link.dataset.recordingLink!;
    link.addEventListener("click", (event) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      const { frequencies, at } = listeningIn(link.hash);
      const onlyTurns = at === undefined && isAllFrequencies(frequencies);
      open(link.hash, { playing: !onlyTurns });
    });
  }

  for (const moment of document.querySelectorAll<HTMLElement>(
    "[data-play-from]",
  )) {
    if (viewer.contains(moment)) continue;
    const hash = recordingAddress({
      frequencies: ALL_FREQUENCIES,
      angles: VIEWS.front,
      at: Number(moment.dataset.playFrom),
    });
    moment.addEventListener("click", (event) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      open(hash, { playing: true });
    });
  }
}
