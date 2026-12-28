/** The moments marked with the moment picker, rounded and written as front matter. */
import { stringify } from "yaml";
import {
  frequencyAtHeight,
  HIGHEST_HERTZ,
  LOWEST_HERTZ,
} from "@/utils/frequency-scale";
import type { SoundPoint } from "../landscape/loudest-near";

export interface PickedMoment {
  at: number;
  frequency: number;
  label: string;
}

/** A point's time and frequency, rounded as they're written in an entry. */
export const momentAt = ({ time, frequency }: SoundPoint, seconds: number) => ({
  // A moment at the very end would have nothing to play.
  at: Math.max(0, Math.min(Math.round(time * 100), seconds * 100 - 1)) / 100,
  frequency: Math.min(
    HIGHEST_HERTZ,
    Math.max(LOWEST_HERTZ, Math.round(frequencyAtHeight(frequency) / 10) * 10),
  ),
});

/** The entry's moments after it changes, with any marked earlier that aren't in it yet. */
export function withUnsaved(
  entry: PickedMoment[],
  { marked, before }: { marked: PickedMoment[]; before: PickedMoment[] },
) {
  const isIn = (moments: PickedMoment[], { at, frequency }: PickedMoment) =>
    moments.some((other) => other.at === at && other.frequency === frequency);
  const unsaved = marked.filter(
    (moment) => !isIn(before, moment) && !isIn(entry, moment),
  );
  return [...entry, ...unsaved];
}

/** The lines for a moment in the entry's `moments`, with a reminder if it has no label. */
export function frontMatterOf({ at, frequency, label }: PickedMoment) {
  const item = { at, frequency, label: label.trim() || "What is heard" };
  return stringify([item], { lineWidth: 0 }).trimEnd().replace(/^/gm, "  ");
}
