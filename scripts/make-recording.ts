/**
 * Makes a recording's files from the recorder's WAV: the audio the site plays,
 * under the name in the entry's `audio` frontmatter, and its spectrogram. Copy
 * the template to the entry's folder first, then run:
 *
 *   npm run recording -- walk.wav <the entry's folder> --from 3:00 --for 1:30
 *
 * Leave out --from to start at the beginning, and --for to go on to the end.
 * Run it again to choose another part. The WAV itself is never changed. It
 * needs ffmpeg installed, but building the site doesn't.
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { clockTime } from "../src/utils/format.ts";
import { secondsIn } from "./recording/clock.ts";
import { saveSpectrogram, SAMPLE_RATE } from "./recording/save-spectrogram.ts";
import { readEntry } from "./shared/entry.ts";
import { fail } from "./shared/fail.ts";
import { run } from "./shared/ffmpeg.ts";

const USAGE =
  "Give the WAV and the entry's folder, such as npm run recording -- walk.wav src/content/recordings/the-creek-at-dawn --from 3:00 --for 1:30";

const { source, folder, part } = choicesFromArguments();
const { frontmatter } = readEntry(folder);
if (!frontmatter.audio) fail("The entry needs `audio` in its frontmatter.");
const audio = path.join(folder, frontmatter.audio);
if (path.resolve(source) === path.resolve(audio)) {
  fail(`${source} is the copy the site plays. Give the original instead.`);
}

const input = [...part, "-i", source, "-map", "0:a:0"];
const decoded = run("ffmpeg", [
  ...input,
  "-ac",
  "1",
  "-ar",
  String(SAMPLE_RATE),
  "-f",
  "f32le",
  "-",
]);
const samples = new Float32Array(new Uint8Array(decoded).buffer);
if (samples.length === 0) fail(`${source} ends before that part starts.`);

// Recorders and phones can write details inside a file, such as the exact
// place, so none of them are copied.
run("ffmpeg", [
  ...input,
  "-map_metadata",
  "-1",
  "-map_chapters",
  "-1",
  "-ar",
  "48000",
  "-b:a",
  "160k",
  "-y",
  audio,
]);
const seconds = await saveSpectrogram(folder, samples, audio);

console.log(`Saved ${audio}, ${clockTime(seconds)} long, and its spectrogram.`);
console.log("Before publishing, listen for voices.");

/** The WAV, the entry's folder, and which part of the WAV to use, as ffmpeg's options. */
function choicesFromArguments() {
  const { positionals, values } = readArguments();
  const [source, folder] = positionals;
  if (positionals.length !== 2) fail(USAGE);
  if (!fs.existsSync(source)) fail(`There's no file at ${source}.`);
  const option = (name: string, time?: string) => {
    if (time === undefined) return [];
    const seconds = secondsIn(time);
    if (seconds === undefined) {
      fail(`"${time}" isn't a time. Write it as 1:30, or as 90 for seconds.`);
    }
    return [name, String(seconds)];
  };
  return {
    source,
    folder,
    part: [...option("-ss", values.from), ...option("-t", values.for)],
  };
}

function readArguments() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: { from: { type: "string" }, for: { type: "string" } },
    });
  } catch {
    return fail(USAGE);
  }
}
