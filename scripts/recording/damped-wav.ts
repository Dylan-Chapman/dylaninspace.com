/** Turns down patches of a recording before it's compressed or drawn. */
import { dampedSound } from "../../src/utils/damped-sound.ts";
import type { Patch } from "../../src/utils/damping.ts";
import { wavOf } from "../../src/utils/wav.ts";
import { fail } from "../shared/fail.ts";
import { run } from "../shared/ffmpeg.ts";

const SAMPLE_RATE = 48_000;

/** The sound that ffmpeg reads with the options in `input`, in stereo, as a WAV. */
export function dampedWav(input: string[], patches: Patch[]) {
  const decoded = run("ffmpeg", [
    ...input,
    "-ac",
    "2",
    "-ar",
    String(SAMPLE_RATE),
    "-f",
    "f32le",
    "-",
  ]);
  const samples = new Float32Array(new Uint8Array(decoded).buffer);
  if (samples.length === 0) fail("The WAV ends before that part starts.");
  const channels = [0, 1].map((channel) =>
    Float32Array.from(
      { length: samples.length / 2 },
      (_, i) => samples[i * 2 + channel],
    ),
  );
  return wavOf(dampedSound(channels, SAMPLE_RATE, patches), SAMPLE_RATE);
}
