/**
 * Draws a recording's spectrogram and saves it in the entry's folder, as
 * spectrogram.webp, with how long the recording is in spectrogram.json. Add
 * the audio file to the entry's folder and its `audio` frontmatter first,
 * then run:
 *
 *   npm run spectrogram -- src/content/recordings/the-creek-at-dawn
 *
 * Run it again after changing the audio file. It needs ffmpeg installed, but
 * building the site doesn't.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {
  audioFingerprint,
  SPECTROGRAM_DETAILS_FILE,
  SPECTROGRAM_FILE,
  type SpectrogramDetails,
} from "../src/utils/spectrogram-files.ts";
import { entryFromArguments } from "./shared/entry.ts";
import { fail } from "./shared/fail.ts";
import { run } from "./shared/ffmpeg.ts";
import { loudnessFrom } from "./spectrogram/loudness.ts";
import { heightOfFrequency } from "../src/utils/frequency-scale.ts";
import { spectrogram } from "./spectrogram/spectrogram.ts";

const SAMPLE_RATE = 44_100;
// Finer than the lines of the page's landscape, so they miss no short sound.
const COLUMNS_PER_SECOND = 100;
const WIDEST_WEBP = 16_383;
const ROWS = 400;
// Wind across a microphone is mostly below this, and can be far louder than
// anything else in a recording. On a very windy one, any cutoff from here to
// 1,000 Hz gave the same scale to within half a decibel.
const RUMBLE_HERTZ = 300;

const { folder, frontmatter } = entryFromArguments(
  "spectrogram",
  "recordings/the-creek-at-dawn",
);
if (!frontmatter.audio) fail("The entry needs `audio` in its frontmatter.");
const audio = path.join(folder, frontmatter.audio);
if (!fs.existsSync(audio)) fail(`There's no audio file at ${audio}.`);

const decoded = run("ffmpeg", [
  "-i",
  audio,
  "-ac",
  "1",
  "-ar",
  String(SAMPLE_RATE),
  "-f",
  "f32le",
  "-",
]);
const samples = new Float32Array(new Uint8Array(decoded).buffer);

const seconds = samples.length / SAMPLE_RATE;
const columns = Math.min(WIDEST_WEBP, Math.round(seconds * COLUMNS_PER_SECOND));
const grid = spectrogram(samples, SAMPLE_RATE, { columns, rows: ROWS });
const rowsAboveRumble = Math.round(
  ROWS * (1 - heightOfFrequency(RUMBLE_HERTZ)),
);
const aboveRumble = grid.power.subarray(0, rowsAboveRumble * columns);
await sharp(transparentImage(loudnessFrom(grid.power, aboveRumble)), {
  raw: { width: columns, height: ROWS, channels: 4 },
})
  .webp({ quality: 1, alphaQuality: 60, effort: 6 })
  .toFile(path.join(folder, SPECTROGRAM_FILE));

const details: SpectrogramDetails = {
  seconds: Math.round(seconds * 1000) / 1000,
  audio: audioFingerprint(fs.readFileSync(audio)),
};
fs.writeFileSync(
  path.join(folder, SPECTROGRAM_DETAILS_FILE),
  JSON.stringify(details, null, 2) + "\n",
);

console.log(`Saved the spectrogram of ${details.seconds} s of sound.`);
listTags();
console.log("Before publishing, listen for voices.");

/** The loudness as the image's opacity, so the page can fill it with any color and the landscape can read its heights from it. */
function transparentImage(loudness: Float32Array) {
  const pixels = new Uint8Array(loudness.length * 4);
  loudness.forEach(
    (amount, i) => (pixels[i * 4 + 3] = Math.round(amount * 255)),
  );
  return pixels;
}

/** Shows what's written inside the audio file, since phones and some recorders save the exact place there. */
function listTags() {
  const tags = run("ffprobe", [
    "-show_entries",
    "format_tags:stream_tags",
    "-of",
    "default=noprint_wrappers=1",
    audio,
  ])
    .toString()
    .trim();
  if (tags) {
    console.log(
      `The audio file is published as it is, with these details inside it. Check that none names a place:\n${tags}`,
    );
  }
}
