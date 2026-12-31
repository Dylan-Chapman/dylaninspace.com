/** Turns down patches of a recording before it's compressed or drawn. */
import { dampedSound } from "../../src/utils/damped-sound.ts";
import type { Patch } from "../../src/utils/damping.ts";
import { wavOf } from "../../src/utils/wav.ts";
import { fail } from "../shared/fail.ts";
import { run } from "../shared/ffmpeg.ts";

const SAMPLE_RATE = 48_000;

/**
 * The part of `source` that ffmpeg reads with the options in `input`, as a WAV.
 * One in mono stays in mono, since ffmpeg makes mono quieter when it spreads it
 * over two channels.
 */
export function dampedWav(source: string, input: string[], patches: Patch[]) {
  const count = Math.min(2, channelsIn(source));
  const decoded = run("ffmpeg", [
    ...input,
    "-ac",
    String(count),
    "-ar",
    String(SAMPLE_RATE),
    "-f",
    "f32le",
    "-",
  ]);
  const samples = new Float32Array(new Uint8Array(decoded).buffer);
  if (samples.length === 0) fail("The WAV ends before that part starts.");
  const channels = Array.from({ length: count }, (_, channel) =>
    Float32Array.from(
      { length: samples.length / count },
      (_, i) => samples[i * count + channel],
    ),
  );
  return wavOf(dampedSound(channels, SAMPLE_RATE, patches), SAMPLE_RATE);
}

function channelsIn(source: string) {
  const options =
    "-select_streams a:0 -show_entries stream=channels -of csv=p=0";
  return Number.parseInt(
    run("ffprobe", [...options.split(" "), source]).toString(),
  );
}
