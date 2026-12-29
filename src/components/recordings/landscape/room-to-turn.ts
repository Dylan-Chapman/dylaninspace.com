/** Pulls the view back to make room as the reader turns the landscape, and moves it closer again once they've let go. */
import { sprung, type Spring } from "./spring";

// Long enough to swipe again, so the view doesn't move between two swipes.
const SETTLES_AFTER_MS = 600;
// The view keeps up with any ordinary turn. This only softens the jump when the
// reader grabs the landscape on its way to the front or the side.
const FASTEST_PULL_BACK_MS = 120;

/** Calls `settled` a moment after the reader lets go, when the view may move closer. */
export function roomToTurn(settled: () => void) {
  let pull: Spring = { at: 0, speed: 0 };
  let isHeld = false;
  let waiting: ReturnType<typeof setTimeout> | undefined;

  function settle() {
    clearTimeout(waiting);
    isHeld = false;
  }

  return {
    /**
     * How far back the view is some time later, from 0 to 1, when the landscape
     * needs this much. It never moves closer while the reader is turning the
     * landscape, or it would go in and out as the landscape spins.
     */
    pullBack(needed: number, elapsed: number) {
      if (pull.at <= needed) {
        const farther = pull.at + elapsed / FASTEST_PULL_BACK_MS;
        pull = { at: Math.min(needed, farther), speed: 0 };
      } else if (isHeld) pull = { at: pull.at, speed: 0 };
      else pull = sprung(pull, needed, elapsed);
      const hasFartherToGo = isHeld ? pull.at < needed : pull.at !== needed;
      return { pullBack: pull.at, hasFartherToGo };
    },
    hold() {
      clearTimeout(waiting);
      isHeld = true;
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
