/** Chooses which object the reader is headed to as they leave Earth, and lets go of it once they're back. */
import {
  aimedAt,
  headedWhileSettingOff,
  type Destination,
} from "./object-trip";

/** What the reader travels toward or points at. */
export interface Aim {
  /** The photograph's pixel there, and how many of its pixels a pixel of the stage spans. */
  toward: number[];
  scale: number;
  /** How many times larger the photograph is than from Earth. */
  grown: number;
}

/**
 * Follows the reader from where they are when the photograph is set at the
 * `current` destination's distance. Everything looks the same from Earth at
 * any distance, so changing it there can't be seen. Unless they're
 * `choosing`, as after a link or a button chose the trip, it holds until
 * they've been back to Earth.
 */
export function tripChoice({
  destinations,
  current,
  choosing,
  away,
  returning,
}: {
  destinations: Destination[];
  current: Destination;
  choosing: boolean;
  /** Whether the reader has left Earth, and whether they're already on the way back. */
  away: boolean;
  returning: boolean;
}) {
  const [photographed] = destinations;
  // Getting back to Earth doesn't let go of a trip that a link chose while
  // the reader was already on the way there.
  let holdsAtEarth = !choosing && away && returning;

  const aimedFromEarth = ({ toward, scale }: Aim) =>
    aimedAt(destinations, toward, scale) ?? photographed;

  return {
    /**
     * Where the reader is headed, now that they're `isAway` from Earth or
     * back at it. `forward` is what they travel toward, if they're moving
     * away from Earth.
     */
    next(isAway: boolean, forward?: Aim): Destination {
      const wasAway = away;
      away = isAway;
      if (wasAway && !away) {
        const holds = holdsAtEarth;
        holdsAtEarth = false;
        if (holds) return current;
        choosing = true;
        return photographed;
      }
      if (!away || !choosing || !forward) return current;
      return wasAway
        ? headedWhileSettingOff(destinations, current, forward)
        : aimedFromEarth(forward);
    },
    /** Where the reader would go if they left Earth toward what they point at. */
    pointingAt: (aim: Aim): Destination =>
      choosing && !away ? aimedFromEarth(aim) : current,
  };
}
