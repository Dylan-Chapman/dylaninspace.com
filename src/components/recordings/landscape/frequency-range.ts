/** The frequencies the reader has chosen to hear. */

/** The lowest and highest frequency, as shares of the way across the landscape. */
export interface FrequencyRange {
  low: number;
  high: number;
}

export const ALL_FREQUENCIES: FrequencyRange = { low: 0, high: 1 };

export const isAllFrequencies = ({ low, high }: FrequencyRange) =>
  low === ALL_FREQUENCIES.low && high === ALL_FREQUENCIES.high;

export const isInRange = ({ low, high }: FrequencyRange, frequency: number) =>
  frequency >= low && frequency <= high;

/** The narrowest range, which keeps the two handles from covering each other. */
export const NARROWEST = 0.06;

/** The range after moving one end, which stops short of the other end and at the edge of the landscape. */
export function movedEnd(
  { low, high }: FrequencyRange,
  end: keyof FrequencyRange,
  to: number,
): FrequencyRange {
  return end === "low"
    ? { low: Math.max(0, Math.min(to, high - NARROWEST)), high }
    : { low, high: Math.min(1, Math.max(to, low + NARROWEST)) };
}
