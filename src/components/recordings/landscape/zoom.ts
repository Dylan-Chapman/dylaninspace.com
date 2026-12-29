/** Closes the landscape in and zooms it out, starting gently and settling gently. */

export interface Zoom {
  /** From 0, the whole recording, to 1, the last few seconds played. */
  running: number;
  /** How fast `running` is changing, per millisecond. */
  speed: number;
}

export const WHOLE: Zoom = { running: 0, speed: 0 };
export const CLOSE: Zoom = { running: 1, speed: 0 };

// Tuned so an eight-minute recording closes in within a second and a half.
const EASE_MS = 240;
const ARRIVED = 0.001;

/**
 * The zoom some time later, on its way to `goal`. It moves like a spring that
 * never bounces, so it can turn back partway without a jolt.
 */
export function zoomed(
  { running, speed }: Zoom,
  goal: number,
  elapsed: number,
) {
  const time = elapsed / EASE_MS;
  const left = Math.exp(-time);
  const there = { running: goal, speed: 0 };
  if (left === 0) return there;

  const away = running - goal;
  const push = speed * EASE_MS + away;
  const next = goal + (away + push * time) * left;
  const nextSpeed = ((push - away - push * time) * left) / EASE_MS;
  const isThere =
    Math.abs(next - goal) + Math.abs(nextSpeed * EASE_MS) < ARRIVED;
  return isThere
    ? there
    : { running: Math.min(1, Math.max(0, next)), speed: nextSpeed };
}
