/** Draws, moves and resizes a patch of damping on the spectrogram, rounded as it's written in an entry. */
import { MOST_DECIBELS, type Patch } from "@/utils/damping";
import {
  frequencyAtHeight,
  heightOfFrequency,
  HIGHEST_HERTZ,
  LOWEST_HERTZ,
} from "@/utils/frequency-scale";

/** A place on the spectrogram, each way from 0 at its left or bottom to 1. */
export interface Spot {
  across: number;
  up: number;
}

type Edge = "from" | "to" | "low" | "high";

/** The edges being dragged, or none of them to move the whole patch. */
export type Grip = Edge[];

const SMALLEST = 0.01;
const NEW_PATCH = { decibels: MOST_DECIBELS / 2, fade: 0.5 };

const edgesOf = ({ from, to, low, high }: Patch, seconds: number) => ({
  from: Math.min(1, from / seconds),
  to: Math.min(1, to / seconds),
  low: heightOfFrequency(low),
  high: heightOfFrequency(high),
});

/** What the pointer would take hold of, if it's on the patch. `reach` is how near an edge counts. */
export function gripAt(
  patch: Patch,
  { across, up }: Spot,
  reach: Spot,
  seconds: number,
): Grip | undefined {
  const { from, to, low, high } = edgesOf(patch, seconds);
  const isOn =
    across >= from - reach.across &&
    across <= to + reach.across &&
    up >= low - reach.up &&
    up <= high + reach.up;
  if (!isOn) return undefined;
  const nearer = (place: number, a: number, b: number, near: number) => {
    const [toA, toB] = [Math.abs(place - a), Math.abs(place - b)];
    if (Math.min(toA, toB) > near) return undefined;
    return toA < toB ? "first" : "second";
  };
  const side = nearer(across, from, to, reach.across);
  const end = nearer(up, low, high, reach.up);
  return [
    ...(side ? [side === "first" ? "from" : "to"] : []),
    ...(end ? [end === "first" ? "low" : "high"] : []),
  ] as Grip;
}

/** The patch after a drag from one spot to another. An edge let go near the spectrogram's own edge goes all the way to it. */
export function dragged(
  patch: Patch,
  grip: Grip,
  { start, end, reach }: { start: Spot; end: Spot; reach: Spot },
  seconds: number,
): Patch {
  const edges = edgesOf(patch, seconds);
  const by = { across: end.across - start.across, up: end.up - start.up };
  if (grip.length === 0) {
    const across = clamp(by.across, -edges.from, 1 - edges.to);
    const up = clamp(by.up, -edges.low, 1 - edges.high);
    return withEdges(patch, seconds, {
      from: edges.from + across,
      to: edges.to + across,
      low: edges.low + up,
      high: edges.high + up,
    });
  }
  const next = { ...edges };
  for (const edge of grip) {
    const isTime = edge === "from" || edge === "to";
    const moved = edges[edge] + (isTime ? by.across : by.up);
    next[edge] = snapped(moved, isTime ? reach.across : reach.up);
  }
  if (grip.includes("from"))
    next.from = Math.min(next.from, next.to - SMALLEST);
  if (grip.includes("to")) next.to = Math.max(next.to, next.from + SMALLEST);
  if (grip.includes("low")) next.low = Math.min(next.low, next.high - SMALLEST);
  if (grip.includes("high"))
    next.high = Math.max(next.high, next.low + SMALLEST);
  return withEdges(patch, seconds, next);
}

/** A new patch between two opposite corners. */
export function patchBetween(
  a: Spot,
  b: Spot,
  reach: Spot,
  seconds: number,
): Patch {
  // Leaves room for the smallest patch when both corners are at the far edge.
  const farthest = 1 - SMALLEST;
  const from = Math.min(
    farthest,
    snapped(Math.min(a.across, b.across), reach.across),
  );
  const low = Math.min(farthest, snapped(Math.min(a.up, b.up), reach.up));
  const to = snapped(Math.max(a.across, b.across), reach.across);
  const high = snapped(Math.max(a.up, b.up), reach.up);
  return withEdges({ from, to, low, high, ...NEW_PATCH }, seconds, {
    from,
    to: Math.max(to, from + SMALLEST),
    low,
    high: Math.max(high, low + SMALLEST),
  });
}

/** Moves a place that's near the spectrogram's edge all the way to it. */
const snapped = (place: number, near: number) =>
  place < near ? 0 : place > 1 - near ? 1 : place;

function withEdges(
  patch: Patch,
  seconds: number,
  { from, to, low, high }: Record<Edge, number>,
): Patch {
  // In tenths of a second, and at least one apart however short the recording.
  const tenths = (share: number) => Math.round(share * seconds * 10);
  const start = clamp(tenths(from), 0, Math.ceil(seconds * 10) - 1);
  const end = Math.max(tenths(to), start + 1);
  const hertz = (height: number) =>
    clamp(
      Math.round(frequencyAtHeight(height) / 10) * 10,
      LOWEST_HERTZ,
      HIGHEST_HERTZ,
    );
  return {
    ...patch,
    from: start / 10,
    to: Math.min(seconds, end / 10),
    low: hertz(low),
    high: hertz(high),
  };
}

const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));
