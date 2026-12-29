/** Moves the view closer or farther like a spring that never bounces, starting gently and settling gently. */

export interface Spring {
  at: number;
  /** How fast `at` is changing, per millisecond. */
  speed: number;
}

// Tuned so an eight-minute recording closes in within a second and a half.
const EASE_MS = 240;
const ARRIVED = 0.001;

/** The spring some time later, on its way to `goal`. It goes from 0 to 1, and can turn back partway without a jolt. */
export function sprung({ at, speed }: Spring, goal: number, elapsed: number) {
  const time = elapsed / EASE_MS;
  const left = Math.exp(-time);
  const there = { at: goal, speed: 0 };
  if (left === 0) return there;

  const away = at - goal;
  const push = speed * EASE_MS + away;
  const next = goal + (away + push * time) * left;
  const nextSpeed = ((push - away - push * time) * left) / EASE_MS;
  const isThere =
    Math.abs(next - goal) + Math.abs(nextSpeed * EASE_MS) < ARRIVED;
  return isThere
    ? there
    : { at: Math.min(1, Math.max(0, next)), speed: nextSpeed };
}
