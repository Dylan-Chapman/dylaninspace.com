/** Draws a recording's spectrogram and saves it in the entry's folder, with how long the recording is and which audio file it goes with. */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import type { Patch } from "../../src/utils/damping.ts";
import { heightOfFrequency } from "../../src/utils/frequency-scale.ts";
import {
  audioFingerprint,
  SPECTROGRAM_DETAILS_FILE,
  SPECTROGRAM_FILE,
  type SpectrogramDetails,
} from "../../src/utils/spectrogram-files.ts";
import { loudnessFrom } from "./loudness.ts";
import { spectrogram } from "./spectrogram.ts";

export const SAMPLE_RATE = 44_100;
// Finer than the times the page's landscape is drawn from, so they miss no
// short sound.
const COLUMNS_PER_SECOND = 100;
const WIDEST_WEBP = 16_383;
const ROWS = 400;
// Wind across a microphone is mostly below this, and can be far louder than
// anything else in a recording. On a very windy one, any cutoff from here to
// 1,000 Hz gave the same scale to within half a decibel.
const RUMBLE_HERTZ = 300;

/**
 * Draws it from the sound before compression, in one channel of `SAMPLE_RATE`
 * samples a second. `audio` is the compressed copy the site plays, and
 * `patches` is what was turned down in both. Returns how long the recording is,
 * in seconds.
 */
export async function saveSpectrogram(
  folder: string,
  samples: Float32Array,
  audio: string,
  patches: Patch[] = [],
) {
  const length = samples.length / SAMPLE_RATE;
  const columns = Math.min(
    WIDEST_WEBP,
    Math.round(length * COLUMNS_PER_SECOND),
  );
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
    seconds: Math.round(length * 1000) / 1000,
    audio: audioFingerprint(fs.readFileSync(audio)),
    ...(patches.length > 0 && { patches }),
  };
  fs.writeFileSync(
    path.join(folder, SPECTROGRAM_DETAILS_FILE),
    JSON.stringify(details, null, 2) + "\n",
  );
  return details.seconds;
}

/** The loudness as the image's opacity, so the page can fill it with any color and the landscape can read its heights from it. */
function transparentImage(loudness: Float32Array) {
  const pixels = new Uint8Array(loudness.length * 4);
  loudness.forEach(
    (amount, i) => (pixels[i * 4 + 3] = Math.round(amount * 255)),
  );
  return pixels;
}
