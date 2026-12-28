/** What the moment picker shows and gives: the seconds in view, and the moments as the entry's front matter. */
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

/** The time at the left of the view, which has the time being played in its middle except near the recording's ends. */
export const viewStart = (playing: number, span: number, seconds: number) =>
  Math.max(0, Math.min(playing - span / 2, seconds - span));

/** A point's time and frequency, rounded as they're written in an entry. */
export const momentAt = ({ time, frequency }: SoundPoint, seconds: number) => ({
  // A moment at the very end would have nothing to play.
  at: Math.max(0, Math.min(Math.round(time * 100), seconds * 100 - 1)) / 100,
  frequency: Math.min(
    HIGHEST_HERTZ,
    Math.max(LOWEST_HERTZ, Math.round(frequencyAtHeight(frequency) / 10) * 10),
  ),
});

/** The entry's whole list of moments, in order, with a reminder for any without a label. */
export function frontMatterOf(moments: PickedMoment[]) {
  if (moments.length === 0) return "";
  const inOrder = moments
    .toSorted((a, b) => a.at - b.at)
    .map(({ at, frequency, label }) => ({
      at,
      frequency,
      label: label.trim() || "What is heard",
    }));
  return stringify({ moments: inOrder }, { lineWidth: 0 }).trim();
}
