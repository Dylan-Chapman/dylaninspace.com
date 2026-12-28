/** Readies a recording's loudness for drawing, with how loud it is around each sound beside it. */
import { LOOK } from "./look";
import { loudestAtLines, type Loudness } from "./loudness";
import { averaged, smoothed, thinned, type Grid } from "./smoothing";

export const SECONDS_PER_COLUMN = 0.05;
/** The most columns of time to draw at once. More would only crowd together. */
export const MOST_COLUMNS = 180;
const MOST_SMOOTHING = { seconds: 0.35, share: 0.045 };

export interface SoundGrid {
  lines: number;
  rows: number;
  /** The seconds from one column to the next. */
  step: number;
  /** How loud each sound is and then how loud it is around there, from 0 to 1, in turn. */
  values: Float32Array;
}

/** The loudness, slightly rounded, with a column for every `SECONDS_PER_COLUMN`. */
export const roundedLoudness = (loudness: Loudness) =>
  smoothed(loudestAtLines(loudness, SECONDS_PER_COLUMN), {
    lines: (LOOK.smoothness * MOST_SMOOTHING.seconds) / SECONDS_PER_COLUMN,
    rows: LOOK.smoothness * MOST_SMOOTHING.share * loudness.rows,
  });

/** Keeps one column of the rounded loudness in every so many. */
export function soundGrid(rounded: Grid, every: number): SoundGrid {
  const kept = thinned(rounded, every);
  const around = averaged(kept, LOOK.crestReach);
  const values = new Float32Array(kept.values.length * 2);
  for (let i = 0; i < kept.values.length; i++) {
    values[i * 2] = kept.values[i] / 255;
    values[i * 2 + 1] = around.values[i] / 255;
  }
  const { lines, rows } = kept;
  return { lines, rows, step: every * SECONDS_PER_COLUMN, values };
}

/** How loud it is at a frequency and time, or, one `channel` on, how loud it is around there. */
export const soundIn = (
  { lines, rows, step, values }: SoundGrid,
  frequency: number,
  time: number,
  channel = 0,
) => between(values, lines, rows, time / step, frequency, 2, channel);

/** How loud a sound is drawn, from 0 to 1. Rounding leaves a very short one a little lower than it was measured. */
export const drawnLoudness = (
  { lines, rows, values }: Grid,
  { time, frequency }: { time: number; frequency: number },
) =>
  between(values, lines, rows, time / SECONDS_PER_COLUMN, frequency, 1, 0) /
  255;

/** The value at a place between four in a grid, or at the grid's edge past it. Each place has as many values as there are `channels`. */
function between(
  values: ArrayLike<number>,
  lines: number,
  rows: number,
  line: number,
  frequency: number,
  channels: number,
  channel: number,
) {
  const x = Math.min(lines - 1, Math.max(0, line));
  const y = Math.min(rows - 1, Math.max(0, (1 - frequency) * rows - 0.5));
  const left = Math.floor(x);
  const top = Math.floor(y);
  const across = x - left;
  const down = y - top;
  const at = (top * lines + left) * channels + channel;
  const right = left + 1 < lines ? channels : 0;
  const under = top + 1 < rows ? lines * channels : 0;
  const above = values[at] * (1 - across) + values[at + right] * across;
  const below =
    values[at + under] * (1 - across) + values[at + under + right] * across;
  return above * (1 - down) + below * down;
}
