/** The pitches the reader has chosen to see and hear. */

/** The lowest and highest pitch, as shares of the way across the landscape. */
export interface PitchRange {
  low: number;
  high: number;
}

export const ALL_PITCHES: PitchRange = { low: 0, high: 1 };

export const isAllPitches = ({ low, high }: PitchRange) =>
  low === ALL_PITCHES.low && high === ALL_PITCHES.high;

export const isInRange = ({ low, high }: PitchRange, pitch: number) =>
  pitch >= low && pitch <= high;

// Keeps the two handles from covering each other.
const NARROWEST = 0.06;

/** The range after moving one end, which stops short of the other end and at the edge of the landscape. */
export function movedEnd(
  { low, high }: PitchRange,
  end: keyof PitchRange,
  to: number,
): PitchRange {
  return end === "low"
    ? { low: Math.max(0, Math.min(to, high - NARROWEST)), high }
    : { low, high: Math.min(1, Math.max(to, low + NARROWEST)) };
}
