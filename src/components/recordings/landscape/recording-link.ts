/** Where a link in a recording's text goes: the recording, seen and heard the way its sentence describes. */
import {
  heightOfFrequency,
  HIGHEST_HERTZ,
  LOWEST_HERTZ,
} from "@/utils/frequency-scale";
import { VIEWS } from "./camera";
import { NARROWEST } from "./frequency-range";
import { PLAIN_ADDRESS, recordingAddress } from "./recording-address";

/** What a recording's page can play, for checking the links in its text. */
export interface InRecording {
  seconds: number;
}

export interface RecordingLinkProps {
  /** The lowest and highest frequency to hear, in hertz. */
  low?: number;
  high?: number;
  /** The view to see the landscape from. */
  from?: keyof typeof VIEWS;
  /** The time to play from, in seconds. */
  at?: number;
}

/**
 * The address for a link in a recording's text. One that asks for something
 * the recording doesn't have stops the build. `recording` is missing outside
 * a recording's text.
 */
export function recordingLinkAddress(
  props: RecordingLinkProps,
  recording: InRecording | undefined,
) {
  if (!recording) {
    throw new Error(
      "<RecordingLink> works only in a recording's text, since it plays that recording.",
    );
  }
  const { low, high, from = "front", at } = props;
  if ([low, high, props.from, at].every((value) => value === undefined)) {
    throw new Error(
      "<RecordingLink> needs something to show or play: low, high, from or at.",
    );
  }
  if (!Object.hasOwn(VIEWS, from)) {
    throw new Error(
      `<RecordingLink from="${from}"> isn't a view. Views: ${Object.keys(VIEWS).join(", ")}.`,
    );
  }
  if (at !== undefined && !(at >= 0 && at < recording.seconds)) {
    throw new Error(
      `<RecordingLink at={${at}}> is outside the recording, which is ${recording.seconds} s long.`,
    );
  }
  for (const frequency of [low, high]) {
    if (frequency === undefined) continue;
    if (!(frequency >= LOWEST_HERTZ && frequency <= HIGHEST_HERTZ)) {
      throw new Error(
        `<RecordingLink> gives a frequency of ${frequency} Hz, but the landscape shows ${LOWEST_HERTZ} to ${HIGHEST_HERTZ} Hz.`,
      );
    }
  }
  if (low !== undefined && high !== undefined && low >= high) {
    throw new Error(
      `<RecordingLink low={${low}} high={${high}}> needs its low frequency to be under its high one.`,
    );
  }
  const frequencies = {
    low: low === undefined ? 0 : heightOfFrequency(low),
    high: high === undefined ? 1 : heightOfFrequency(high),
  };
  if (frequencies.high - frequencies.low < NARROWEST) {
    throw new Error(
      `<RecordingLink> asks for ${low ?? LOWEST_HERTZ} to ${high ?? HIGHEST_HERTZ} Hz, but the landscape's handles can't get that close together. Give it a wider range.`,
    );
  }
  return (
    recordingAddress({ frequencies, angles: VIEWS[from], at }) || PLAIN_ADDRESS
  );
}
