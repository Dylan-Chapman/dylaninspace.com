/**
 * Makes the sample recordings: made-up chirps, a three-note call, a trill and
 * a low coo over wind noise, and a few seconds cut from it for an entry that
 * says very little. They let a recording's page be checked before the site has
 * a real one. Nothing in them was recorded. It draws their spectrograms too.
 * Run it with `npm run sample-recordings`.
 */
import path from "node:path";
import { dampedSound } from "../src/utils/damped-sound.ts";
import { random } from "../src/utils/random.ts";
import { patchesIn } from "./recording/entry-damping.ts";
import { saveSpectrogram, SAMPLE_RATE } from "./recording/save-spectrogram.ts";
import { run } from "./shared/ffmpeg.ts";

const SECONDS = 60;

const sound = new Float32Array(SAMPLE_RATE * SECONDS);
const noise = random(7);

addWind();
for (const start of [1.8, 9.4, 10.6, 17.2, 27, 35.5, 36.7, 49, 55.2]) {
  addChirps(start);
}
for (const start of [5, 22, 33, 52]) addThreeNoteCall(start, 0.3);
for (const start of [13, 43]) addThreeNoteCall(start, 0.12);
for (const start of [18.6, 46]) addTrill(start);
for (const start of [29, 30.4, 32]) addCoo(start);

await save("a-made-up-recording", "made-up-recording.mp3", sound);
await save("a-few-chirps", "a-few-chirps.mp3", secondsOfSound(9, 15));

function secondsOfSound(from: number, to: number) {
  return sound.slice(from * SAMPLE_RATE, to * SAMPLE_RATE);
}

/** Saves a sample recording's audio and spectrogram beside its entry, turned down where the entry asks. */
async function save(slug: string, file: string, sound: Float32Array) {
  const folder = path.join("samples/recordings", slug);
  const patches = patchesIn(folder);
  const [samples] = dampedSound([sound], SAMPLE_RATE, patches);
  const audio = path.join(folder, file);
  run(
    "ffmpeg",
    [
      "-f",
      "f32le",
      "-ar",
      String(SAMPLE_RATE),
      "-ac",
      "1",
      "-i",
      "-",
      "-b:a",
      "56k",
      "-metadata",
      "title=Synthetic test sound",
      "-y",
      audio,
    ],
    new Uint8Array(samples.buffer),
  );
  await saveSpectrogram(folder, samples, audio, patches);
  console.log(`Saved ${audio} and its spectrogram.`);
}

/** Low noise that swells and fades like gusts, over a faint steady hiss. */
function addWind() {
  let low = 0;
  let lower = 0;
  for (let i = 0; i < sound.length; i++) {
    const time = i / SAMPLE_RATE;
    const hiss = noise.range(-1, 1);
    // Two filters in a row leave mostly what's below about 200 Hz.
    low += 0.03 * (hiss - low);
    lower += 0.03 * (low - lower);
    const gust =
      0.5 + 0.3 * Math.sin(time * 0.9) + 0.2 * Math.sin(time * 2.3 + 1);
    sound[i] += lower * gust * 0.9 + hiss * 0.002;
  }
}

/** Four quick chirps, each rising and then falling a little. */
function addChirps(start: number) {
  for (let chirp = 0; chirp < 4; chirp++) {
    addNote(start + chirp * 0.17, 0.09, 0.22, (part) => {
      const rise = Math.sin(part * Math.PI * 0.7);
      return 3200 + 2600 * rise;
    });
  }
}

/** Three whistled notes, each lower than the one before, with a faint overtone. */
function addThreeNoteCall(start: number, volume: number) {
  [2500, 2100, 1750].forEach((frequency, i) => {
    const slide = (part: number) => frequency * (1 - 0.03 * part);
    addNote(start + i * 0.48, 0.38, volume, slide);
    addNote(start + i * 0.48, 0.38, volume / 12, (part) => 2 * slide(part));
  });
}

/** A run of pulses too quick to count, each falling in frequency. */
function addTrill(start: number) {
  for (let pulse = 0; pulse < 26; pulse++) {
    const swell = Math.sin((Math.PI * (pulse + 1)) / 27);
    addNote(
      start + pulse * 0.055,
      0.03,
      0.16 * swell,
      (part) => 7200 - 1800 * part,
    );
  }
}

/** One low, soft note that rises a little and falls back. */
function addCoo(start: number) {
  addNote(start, 0.7, 0.2, (part) => 480 + 90 * Math.sin(part * Math.PI));
}

/** One note that fades in and out, its frequency given at each part of it from 0 to 1. */
function addNote(
  start: number,
  length: number,
  volume: number,
  frequencyAt: (part: number) => number,
) {
  const count = Math.round(length * SAMPLE_RATE);
  let turn = 0;
  for (let i = 0; i < count; i++) {
    const part = i / count;
    turn += (2 * Math.PI * frequencyAt(part)) / SAMPLE_RATE;
    sound[Math.round(start * SAMPLE_RATE) + i] +=
      volume * Math.sin(Math.PI * part) ** 2 * Math.sin(turn);
  }
}
