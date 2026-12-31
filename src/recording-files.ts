/** What a recording's page plays and draws, from the files in its folder. */
import fs from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import type { CollectionEntry } from "astro:content";
import sharp from "sharp";
import type { Loudness } from "@/components/recordings/landscape/loudness";
import { patchPastEnd } from "@/utils/damping";
import { clockTime } from "@/utils/format";
import {
  audioFingerprint,
  SPECTROGRAM_DETAILS_FILE,
  SPECTROGRAM_FILE,
  type SpectrogramDetails,
} from "@/utils/spectrogram-files";

type Recording = CollectionEntry<"recordings">;

/**
 * Where a recording's audio and spectrogram are, and how long it is. A
 * missing spectrogram, or one drawn for another version of the audio, stops
 * the build.
 */
export function filesOf({ id, data, filePath }: Recording) {
  const folder = path.dirname(filePath!);
  const audio = path.join(folder, data.audio);
  if (!fs.existsSync(audio)) {
    throw new Error(`${id}: there's no audio file at ${audio}.`);
  }
  const details = path.join(folder, SPECTROGRAM_DETAILS_FILE);
  const saved: SpectrogramDetails | undefined = fs.existsSync(details)
    ? JSON.parse(fs.readFileSync(details, "utf8"))
    : undefined;
  if (saved?.audio !== audioFingerprint(fs.readFileSync(audio))) {
    throw new Error(
      `${id}: its spectrogram ${saved ? "was drawn for another audio file" : "hasn't been drawn"}. Make both again from the original: npm run recording -- <the WAV> ${folder}`,
    );
  }
  if (!isDeepStrictEqual(saved.patches ?? [], data.damping?.patches ?? [])) {
    throw new Error(
      `${id}: its damping changed since its audio was made. Make the audio again from the original, with the same --from and --to: npm run recording -- <the WAV> ${folder}`,
    );
  }
  const late = data.moments.find(({ at }) => at >= saved.seconds);
  if (late) {
    throw new Error(
      `${id}: the moment "${late.label}" is at ${late.at} s, but the recording is ${saved.seconds} s long.`,
    );
  }
  const latePatch = patchPastEnd(data.damping?.patches ?? [], saved.seconds);
  if (latePatch) {
    throw new Error(
      `${id}: a patch of damping starts at ${latePatch.from} s, but the recording is ${saved.seconds} s long.`,
    );
  }
  return {
    audio,
    format: path.extname(audio).slice(1) as "mp3" | "m4a",
    spectrogram: path.join(folder, SPECTROGRAM_FILE),
    seconds: saved.seconds,
  };
}

/** How loud each frequency is through time, read from the spectrogram as finely as the browser reads it. */
export async function loudnessOf(recording: Recording): Promise<Loudness> {
  const { spectrogram, seconds } = filesOf(recording);
  const image = sharp(spectrogram);
  const { width, height } = await image.metadata();
  const [columns, rows] = [Math.ceil(width / 2), Math.ceil(height / 2)];
  const values = await image
    .extractChannel("alpha")
    .resize(columns, rows, { fit: "fill" })
    .raw()
    .toBuffer();
  return { columns, rows, columnsPerSecond: columns / seconds, values };
}

/** How long a recording is, such as "1:05". */
export const lengthOf = (recording: Recording) =>
  clockTime(filesOf(recording).seconds);
