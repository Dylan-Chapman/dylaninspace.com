/** Keeps the page's address in step with how a recording is seen and heard in its viewer. */
import { replaceAddress } from "@/components/common/viewer/viewer-history";
import {
  isRecordingAddress,
  PLAIN_ADDRESS,
  recordingAddress,
  type Listening,
} from "./landscape/recording-address";

// Browsers limit how often a page can change its address, so it waits for a
// drag to pause.
const SETTLED_MS = 300;

/** Returns the address the viewer already shows, with what to call when the reader changes something and when the viewer closes. */
export function addressInStep(listeningNow: () => Listening) {
  let waiting: number | undefined;

  const address = {
    known: "",
    changed() {
      address.stop();
      waiting = window.setTimeout(() => {
        // Without the viewer's own step in the history, this would change the
        // page's address.
        if (!isRecordingAddress(location.hash)) return;
        address.known = recordingAddress(listeningNow()) || PLAIN_ADDRESS;
        replaceAddress(address.known);
      }, SETTLED_MS);
    },
    stop: () => clearTimeout(waiting),
  };
  return address;
}
