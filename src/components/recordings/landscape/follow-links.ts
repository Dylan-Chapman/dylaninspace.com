/** Makes the links in a recording's text show and play what their sentences mention. */
import { listeningIn } from "../recording-address";
import { scrollToPlayer } from "../scroll-to-player";
import { isAllFrequencies } from "./frequency-range";

export function followLinks(
  recording: HTMLElement,
  audio: HTMLAudioElement,
  follow: (address: string) => void,
) {
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    "a[data-recording-link]",
  )) {
    link.href = link.dataset.recordingLink!;
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      // The browser still goes to the address, so Back returns to the text.
      follow(link.hash);
      const { frequencies, at } = listeningIn(link.hash);
      if (at !== undefined || !isAllFrequencies(frequencies)) void audio.play();
      scrollToPlayer(recording);
    });
  }
}
