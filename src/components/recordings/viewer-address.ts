/** Keeps the page's address in step with how a recording is seen and heard in its viewer. */
import {
  recordingAddress,
  type Listening,
} from "./landscape/recording-address";

// Browsers limit how often a page can change its address, so it waits for a
// drag to pause.
const SETTLED_MS = 300;

/** Returns what to call when the reader changes something and when the viewer closes. */
export function addressOnceSettled(
  listeningNow: () => Listening,
  changeAddress: (address: string) => void,
) {
  let waiting: number | undefined;
  const stop = () => clearTimeout(waiting);
  return {
    changed() {
      stop();
      waiting = window.setTimeout(
        () => changeAddress(recordingAddress(listeningNow())),
        SETTLED_MS,
      );
    },
    stop,
  };
}
