/**
 * Makes a recording's files from the recorder's WAV: the audio the site plays
 * and its spectrogram. For a new recording, it also makes the entry's folder
 * and a draft index.mdx to fill in:
 *
 *   npm run recording -- walk.wav the-creek-at-dawn --from 3:00 --to 4:30
 *
 * Leave out --from to start at the beginning, and --to to go on to the end.
 * Run it again to choose another part; an index.mdx that exists is never
 * changed, and neither is the WAV. A folder such as samples/recordings/creek
 * works in place of the name. When the entry has `damping`, its patches are
 * turned down in both the audio and the spectrogram. It needs ffmpeg
 * installed, but building the site doesn't.
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { patchPastEnd } from "../src/utils/damping.ts";
import { clockTime } from "../src/utils/format.ts";
import { secondsIn } from "./recording/clock.ts";
import { dampedWav } from "./recording/damped-wav.ts";
import { patchesIn } from "./recording/entry-damping.ts";
import { newEntry } from "./recording/new-entry.ts";
import { saveSpectrogram, SAMPLE_RATE } from "./recording/save-spectrogram.ts";
import { readEntry } from "./shared/entry.ts";
import { fail } from "./shared/fail.ts";
import { run } from "./shared/ffmpeg.ts";

const USAGE =
  "Give the WAV and the recording's name, such as npm run recording -- walk.wav the-creek-at-dawn --from 3:00 --to 4:30";

const { source, folder, part } = choicesFromArguments();
const slug = path.basename(folder);
const index = path.join(folder, "index.mdx");
const isNew = !fs.existsSync(index);
const audio = path.join(folder, isNew ? `${slug}.mp3` : audioNamed(folder));
if (path.resolve(source) === path.resolve(audio)) {
  fail(`${source} is the copy the site plays. Give the original instead.`);
}

const patches = isNew ? [] : patchesIn(folder);
const original = [...part, "-i", source, "-map", "0:a:0"];
const damped =
  patches.length > 0 ? dampedWav(source, original, patches) : undefined;
const input = damped ? ["-i", "-"] : original;
const decoded = run(
  "ffmpeg",
  [...input, "-ac", "1", "-ar", String(SAMPLE_RATE), "-f", "f32le", "-"],
  damped,
);
const samples = new Float32Array(new Uint8Array(decoded).buffer);
if (samples.length === 0) fail(`${source} ends before that part starts.`);
const late = patchPastEnd(patches, samples.length / SAMPLE_RATE);
if (late) {
  fail(
    `The entry has a patch of damping from ${late.from} s, but this part is only ${(samples.length / SAMPLE_RATE).toFixed(1)} s long. Move the patch or take it out.`,
  );
}

fs.mkdirSync(folder, { recursive: true });

// Recorders and phones can write details inside a file, such as the exact
// place, so none of them are copied.
run(
  "ffmpeg",
  [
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
  ],
  damped,
);
const seconds = await saveSpectrogram(folder, samples, audio, patches);

console.log(`Saved ${audio}, ${clockTime(seconds)} long, and its spectrogram.`);
if (damped) console.log("Turned down what the entry's damping asks for.");
if (isNew) {
  const recorded = fs.statSync(source).mtime;
  fs.writeFileSync(index, newEntry({ slug, recorded, shared: new Date() }));
  console.log(
    `Started ${index} as a draft. Check the day it was recorded, which is the WAV's own date.`,
  );
}
console.log("Before publishing, listen for voices.");

function audioNamed(folder: string): string {
  const { audio } = readEntry(folder).frontmatter;
  return audio ?? fail("The entry needs `audio` in its frontmatter.");
}

/** The entry's folder, from a recording's name or the folder itself. */
function folderFor(entry: string) {
  const folder = /[\\/]/.test(entry)
    ? path.normalize(entry)
    : path.join("src/content/recordings", entry);
  const parent = path.dirname(path.resolve(folder));
  if (path.basename(parent) !== "recordings" || !fs.existsSync(parent)) {
    fail(`${entry} isn't in a recordings folder that exists.`);
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(path.basename(folder))) {
    fail(
      "Name the recording in lowercase words joined by hyphens, such as the-creek-at-dawn.",
    );
  }
  return folder;
}

/** The WAV, the entry's folder, and which part of the WAV to use, as ffmpeg's options. */
function choicesFromArguments() {
  const { positionals, values } = readArguments();
  const [source, entry] = positionals;
  if (positionals.length !== 2) fail(USAGE);
  if (!fs.existsSync(source)) fail(`There's no file at ${source}.`);
  const secondsOf = (time?: string) => {
    if (time === undefined) return undefined;
    const seconds = secondsIn(time);
    if (seconds === undefined) {
      fail(`"${time}" isn't a time. Write it as 1:30, or as 90 for seconds.`);
    }
    return seconds;
  };
  const from = secondsOf(values.from) ?? 0;
  const to = secondsOf(values.to) ?? Infinity;
  if (to <= from) fail("--to has to be later in the WAV than --from.");
  return {
    source,
    folder: folderFor(entry),
    part: [
      "-ss",
      String(from),
      ...(to === Infinity ? [] : ["-to", String(to)]),
    ],
  };
}

function readArguments() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: { from: { type: "string" }, to: { type: "string" } },
    });
  } catch {
    return fail(USAGE);
  }
}
