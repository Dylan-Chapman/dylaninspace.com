/** What a recording's page plays and draws, from the files in its folder. */
import fs from "node:fs";
import path from "node:path";
import type { CollectionEntry } from "astro:content";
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
 * missing spectrogram, or one drawn from another version of the audio, stops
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
      `${id}: its spectrogram ${saved ? "was drawn from another audio file" : "hasn't been drawn"}. Run npm run spectrogram -- ${folder}`,
    );
  }
  const late = data.moments.find(({ at }) => at >= saved.seconds);
  if (late) {
    throw new Error(
      `${id}: the moment "${late.label}" is at ${late.at} s, but the recording is ${saved.seconds} s long.`,
    );
  }
  return {
    audio,
    format: path.extname(audio).slice(1) as "mp3" | "m4a",
    spectrogram: path.join(folder, SPECTROGRAM_FILE),
    seconds: saved.seconds,
  };
}

/** How long a recording is, such as "1:05". */
export const lengthOf = (recording: Recording) =>
  clockTime(filesOf(recording).seconds);
