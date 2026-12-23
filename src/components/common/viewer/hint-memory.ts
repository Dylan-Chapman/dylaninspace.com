/** Remembers what the reader has done in the viewers, on this visit and earlier ones, so a hint lists only what's left. */
import {
  isHintOver,
  readProgress,
  withDone,
  withVisit,
  type HintProgress,
} from "./hint-progress";

const STORED = "viewer-hints";

function loadProgress() {
  try {
    return readProgress(localStorage.getItem(STORED));
  } catch {
    return readProgress(null);
  }
}

function saveProgress(progress: HintProgress) {
  try {
    localStorage.setItem(STORED, JSON.stringify(progress));
  } catch {
    // Without storage, the hints start afresh on the next visit.
  }
}

export function hintMemory() {
  let progress = loadProgress();
  // A hint on its last visit stays until the reader leaves, rather than
  // going as soon as they use its view.
  const visitsAtLoad = progress.visits;
  const visited = new Set<string>();

  return {
    isDone: (action: string) => progress.done.includes(action),

    isOver: (hint: string, actions: string[]) =>
      isHintOver({ ...progress, visits: visitsAtLoad }, hint, actions),

    /** Remembers that the reader used a view while its hint showed, and which of the hint's actions they did. */
    used(hint: string, done: string[]) {
      const isNews = done.some((action) => !progress.done.includes(action));
      if (visited.has(hint) && !isNews) return;
      if (!visited.has(hint)) progress = withVisit(progress, hint);
      visited.add(hint);
      progress = withDone(progress, done);
      saveProgress(progress);
    },
  };
}
