/** Reads and writes the part of a recording's address after the #. */
// For example, #recording?low=1200&high=5000&from=side, or, for angles the
// reader has turned to by hand, #recording?turn=-40&tilt=25. `at` is a time in
// seconds, as in #recording?at=18.5.
import { heightOfFrequency, frequencyAtHeight } from "@/utils/frequency-scale";
import { turnedBy, VIEWS, type Angles } from "./camera";
import {
  ALL_FREQUENCIES,
  movedEnd,
  type FrequencyRange,
} from "./frequency-range";

/** The address of a recording as its page opens. */
export const PLAIN_ADDRESS = "#recording";

/** How a recording is being seen and heard. */
export interface Listening {
  frequencies: FrequencyRange;
  angles: Angles;
  /** The time it's stopped at, in seconds. */
  at?: number;
}

type ViewName = keyof typeof VIEWS;
const isViewName = (name: string | null): name is ViewName =>
  name !== null && Object.hasOwn(VIEWS, name);

export const isRecordingAddress = (hash: string) =>
  hash === PLAIN_ADDRESS || hash.startsWith(`${PLAIN_ADDRESS}?`);

const DEGREES = 180 / Math.PI;
const wholeDegrees = (radians: number) => Math.round(radians * DEGREES);
// Turning all the way around comes back to the same view.
const withinOneTurn = (degrees: number) =>
  degrees - 360 * Math.round(degrees / 360);

function anglesParts(angles: Angles) {
  const named = Object.entries(VIEWS).find(([, view]) => view === angles);
  if (named) return named[0] === "front" ? [] : [`from=${named[0]}`];
  return [
    `turn=${withinOneTurn(wholeDegrees(angles.turn))}`,
    `tilt=${wholeDegrees(angles.tilt)}`,
  ];
}

const hertzAt = (frequency: number) =>
  Math.round(frequencyAtHeight(frequency) / 10) * 10;

/** The address for a way of listening, or nothing for how the page opens. */
export function recordingAddress({ frequencies, angles, at }: Listening) {
  const parts = [
    ...(frequencies.low > ALL_FREQUENCIES.low
      ? [`low=${hertzAt(frequencies.low)}`]
      : []),
    ...(frequencies.high < ALL_FREQUENCIES.high
      ? [`high=${hertzAt(frequencies.high)}`]
      : []),
    ...anglesParts(angles),
    ...(at !== undefined ? [`at=${Number(at.toFixed(1))}`] : []),
  ];
  return parts.length ? `${PLAIN_ADDRESS}?${parts.join("&")}` : "";
}

/** The way of listening an address asks for. What it leaves out, or gives wrongly, is as the page opens. */
export function listeningIn(hash: string): Listening {
  const values = new URLSearchParams(
    isRecordingAddress(hash) ? hash.slice(PLAIN_ADDRESS.length + 1) : "",
  );
  // A value left empty counts as missing, where Number would read it as 0.
  const numberIn = (name: string) => {
    const text = values.get(name)?.trim();
    return text && Number.isFinite(Number(text)) ? Number(text) : undefined;
  };

  let frequencies = ALL_FREQUENCIES;
  const [low, high] = [numberIn("low"), numberIn("high")];
  if (low !== undefined && low > 0)
    frequencies = movedEnd(frequencies, "low", heightOfFrequency(low));
  if (high !== undefined && high > 0)
    frequencies = movedEnd(frequencies, "high", heightOfFrequency(high));

  const from = values.get("from");
  const [turn, tilt] = [numberIn("turn"), numberIn("tilt")];
  let angles: Angles = isViewName(from) ? VIEWS[from] : VIEWS.front;
  if (turn !== undefined && tilt !== undefined) {
    const level = { turn: 0, tilt: 0 };
    angles = turnedBy(level, { turn: turn / DEGREES, tilt: tilt / DEGREES });
  }

  const at = numberIn("at");
  return { frequencies, angles, ...(at !== undefined && at >= 0 && { at }) };
}
