/** Keeps the page's address in step with how the recording is seen and heard, and follows links to other ways of listening. */
import {
  isRecordingAddress,
  listeningIn,
  PLAIN_ADDRESS,
  recordingAddress,
  type Listening,
} from "./recording-address";

// Browsers limit how often a page can change its address, so it waits for a
// drag to pause.
const SETTLED_MS = 300;

/**
 * Shows what the page's address asks for whenever it changes.
 * Returns what to call when the reader changes something, how to follow an
 * address, such as a clicked link's, and how to start with the page's own.
 */
export function addressInStep(
  listeningNow: () => Listening,
  show: (listening: Listening) => void,
) {
  let known = "";
  let waiting: number | undefined;
  const leaving = new AbortController();

  function follow(hash: string) {
    known = hash;
    show(listeningIn(hash));
  }

  function changed() {
    clearTimeout(waiting);
    // Leaving the page stops the sound, which counts as a change too.
    if (leaving.signal.aborted) return;
    waiting = window.setTimeout(() => {
      const next = recordingAddress(listeningNow());
      if (!next && !isRecordingAddress(location.hash)) return;
      // A link's step in the history keeps some address after the #, since
      // Astro loads the page again on going forward to one without.
      known = next || PLAIN_ADDRESS;
      // Changed in place, so the back button still leaves the page.
      history.replaceState(history.state, "", known);
    }, SETTLED_MS);
  }

  window.addEventListener(
    "hashchange",
    () => {
      const { hash } = location;
      if (hash === known) return;
      if (!hash || isRecordingAddress(hash)) follow(hash);
    },
    { signal: leaving.signal },
  );
  document.addEventListener(
    "astro:before-preparation",
    () => {
      clearTimeout(waiting);
      leaving.abort();
    },
    { signal: leaving.signal },
  );

  function start() {
    if (isRecordingAddress(location.hash)) follow(location.hash);
  }

  return { changed, follow, start };
}
