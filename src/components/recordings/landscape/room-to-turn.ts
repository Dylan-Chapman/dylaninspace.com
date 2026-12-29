/** Decides how far the view pulls back as the reader turns the landscape. */

// Long enough to swipe again, so the view doesn't move between two swipes.
const SETTLES_AFTER_MS = 600;

/**
 * Pulls back only as far as the landscape needs. While the reader is turning
 * it, the view never moves closer again, or it would go in and out as the
 * landscape spins. Calls `settled` a moment after they let go, when the view
 * may move closer.
 */
export function roomToTurn(settled: () => void) {
  let most = 0;
  let isTurning = false;
  let waiting: ReturnType<typeof setTimeout> | undefined;

  function settle() {
    clearTimeout(waiting);
    isTurning = false;
  }

  return {
    /** How far to pull back, from 0 to 1, when the landscape needs this much. */
    pullBack(needed: number) {
      most = isTurning ? Math.max(most, needed) : needed;
      return most;
    },
    turning() {
      clearTimeout(waiting);
      isTurning = true;
    },
    letGo() {
      clearTimeout(waiting);
      waiting = setTimeout(() => {
        settle();
        settled();
      }, SETTLES_AFTER_MS);
    },
    /** For a view chosen outright, which there's no need to wait for. */
    settle,
  };
}
