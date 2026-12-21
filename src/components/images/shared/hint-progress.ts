/** Remembers which of the viewer's hints the reader has followed, so each hint shows only what they haven't done yet. */

/** The actions the reader has done, and on how many visits they've used each hint's view while its hint showed. */
export interface HintProgress {
  done: string[];
  visits: Record<string, number>;
}

/** The event the trip's stage sends when the reader taps or clicks a name, which is one of the trip hint's actions. */
export const TRIP_NAME_TAPPED = "trip-name-tapped";

/** A hint shows on this many visits at most, so one action the reader never needs doesn't stay for good. */
export const VISITS_SHOWN = 3;

/** Reads stored progress, starting afresh from anything unreadable. */
export function readProgress(stored: string | null): HintProgress {
  try {
    const { done, visits } = JSON.parse(stored ?? "{}");
    return {
      done: Array.isArray(done)
        ? done.filter((a) => typeof a === "string")
        : [],
      visits:
        visits && typeof visits === "object" && !Array.isArray(visits)
          ? Object.fromEntries(
              Object.entries(visits).filter(
                (entry): entry is [string, number] =>
                  typeof entry[1] === "number",
              ),
            )
          : {},
    };
  } catch {
    return { done: [], visits: {} };
  }
}

/** Whether a hint has nothing left to show: the reader has done all its actions, or seen it on enough visits. */
export function isHintOver(
  progress: HintProgress,
  hint: string,
  actions: string[],
): boolean {
  return (
    (progress.visits[hint] ?? 0) >= VISITS_SHOWN ||
    actions.every((action) => progress.done.includes(action))
  );
}

export function withDone(
  progress: HintProgress,
  actions: string[],
): HintProgress {
  return { ...progress, done: [...new Set([...progress.done, ...actions])] };
}

export function withVisit(progress: HintProgress, hint: string): HintProgress {
  return {
    ...progress,
    visits: { ...progress.visits, [hint]: (progress.visits[hint] ?? 0) + 1 },
  };
}
