/** How far a recording is turned down at each time and frequency, from patches set by hand. */
import { formatFrequency } from "./format.ts";
import {
  heightOfFrequency,
  HIGHEST_HERTZ,
  LOWEST_HERTZ,
} from "./frequency-scale.ts";

/** A stretch of time and frequency to turn down, most in its middle and less toward its edges. */
export interface Patch {
  /** When it starts and ends, in seconds. */
  from: number;
  to: number;
  /** Its lowest and highest frequency, in hertz. */
  low: number;
  high: number;
  /** How far its middle is turned down. */
  decibels: number;
  /** How much of the way from its edges to its middle it takes to fade in, from 0 to 1. */
  fade: number;
}

export interface Damping {
  /** What is turned down, such as "Distant highway". */
  sound: string;
  patches: Patch[];
}

// Farther down than this, what's left of a sound starts to waver and bubble,
// and the place sounds quieter than it was.
export const MOST_DECIBELS = 12;
export const LEAST_FADE = 0.1;

// The times in an entry are rounded, so one at the end can fall just short of it.
const TIME_ROUNDING = 0.1;
const HEIGHT_ROUNDING = 1e-6;

/** How much of a patch's strength there is at a time and at a height on the spectrogram, each from 0 to 1. */
export function sharesOf(patch: Patch, seconds: number) {
  const { from, to, low, high, fade } = patch;
  return {
    atTime: shareBetween(from, to, fade, {
      start: TIME_ROUNDING,
      end: seconds - TIME_ROUNDING,
    }),
    atHeight: shareBetween(
      heightOfFrequency(low),
      heightOfFrequency(high),
      fade,
      { start: HEIGHT_ROUNDING, end: 1 - HEIGHT_ROUNDING },
    ),
  };
}

/** Fades in from each edge, except from one at the recording's own edge, where there's nothing beside it to blend with. */
function shareBetween(
  from: number,
  to: number,
  fade: number,
  { start, end }: { start: number; end: number },
) {
  const fadeLength = (fade * (to - from)) / 2;
  return (place: number) => {
    const inside = Math.min(
      from <= start ? Infinity : place - from,
      to >= end ? Infinity : to - place,
    );
    const share = Math.min(1, Math.max(0, inside / fadeLength));
    return share * share * (3 - 2 * share);
  };
}

/** Patches that overlap add up, but only so far. */
export const inAll = (decibels: number[]) =>
  Math.min(
    MOST_DECIBELS,
    decibels.reduce((sum, amount) => sum + amount, 0),
  );

/** Returns how to find how many decibels a time and a height on the spectrogram are turned down. */
export function decibelsDown(patches: Patch[], seconds: number) {
  const shares = patches.map((patch) => sharesOf(patch, seconds));
  return (time: number, height: number) =>
    inAll(
      patches.map(
        ({ decibels }, i) =>
          decibels * shares[i].atTime(time) * shares[i].atHeight(height),
      ),
    );
}

/** The first patch that would do nothing, since the recording ends before it starts. */
export const patchPastEnd = (patches: Patch[], seconds: number) =>
  patches.find(({ from }) => from >= seconds);

/** What the recording's page says about it, such as "Distant highway turned down by up to 8 dB, below 1.1 kHz". */
export function dampingNote({ sound, patches }: Damping, seconds: number) {
  const most = Math.round(mostDecibels(patches, seconds) * 2) / 2;
  const where = joined(patches).map(frequenciesIn);
  return `${sound} turned down by up to ${most} dB, ${inWords.format(where)}`;
}

const inWords = new Intl.ListFormat("en-US");

type Range = Pick<Patch, "low" | "high">;

/** The ranges of frequencies the patches cover, from the lowest up, with those that overlap or touch as one. */
function joined(patches: Patch[]) {
  const ranges: Range[] = [];
  for (const { low, high } of patches.toSorted((a, b) => a.low - b.low)) {
    const below = ranges.at(-1);
    if (below && low <= below.high) below.high = Math.max(below.high, high);
    else ranges.push({ low, high });
  }
  return ranges;
}

function frequenciesIn({ low, high }: Range) {
  const [fromLowest, toHighest] = [low <= LOWEST_HERTZ, high >= HIGHEST_HERTZ];
  if (fromLowest && toHighest) return "at all frequencies";
  if (fromLowest) return `below ${formatFrequency(high)}`;
  if (toHighest) return `above ${formatFrequency(low)}`;
  return `from ${formatFrequency(low)} to ${formatFrequency(high)}`;
}

/** The most that patches turn anything down, looking at a grid of places and at each one's middle. */
function mostDecibels(patches: Patch[], seconds: number) {
  const STEPS = 100;
  const down = decibelsDown(patches, seconds);
  let most = Math.max(
    ...patches.map(({ from, to, low, high }) =>
      down(
        (from + Math.min(to, seconds)) / 2,
        (heightOfFrequency(low) + heightOfFrequency(high)) / 2,
      ),
    ),
  );
  for (let x = 0; x <= STEPS; x++)
    for (let y = 0; y <= STEPS; y++)
      most = Math.max(most, down((x / STEPS) * seconds, y / STEPS));
  return most;
}
