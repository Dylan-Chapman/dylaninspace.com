/** What `npm run spectrogram` saves in a recording's folder. */
import { createHash } from "node:crypto";

export const SPECTROGRAM_FILE = "spectrogram.webp";
export const SPECTROGRAM_DETAILS_FILE = "spectrogram.json";

export interface SpectrogramDetails {
  /** How long the recording is. */
  seconds: number;
  /** The fingerprint of the audio file it was drawn from. */
  audio: string;
}

/** Tells whether an audio file has changed since its spectrogram was drawn. */
export const audioFingerprint = (file: Uint8Array) =>
  createHash("sha256").update(file).digest("hex").slice(0, 16);
