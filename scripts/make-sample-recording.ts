/**
 * Makes the sample recording: made-up chirps, a three-note call and a trill
 * over low wind noise, so the recording's page can be checked before the
 * site has a real one. Nothing in it was recorded. Run it with
 * `npm run sample-recording`, then draw its spectrogram again with
 * `npm run spectrogram -- samples/recordings/a-made-up-recording`.
 */
import path from "node:path";
import { random } from "../src/utils/random.ts";
import { run } from "./shared/ffmpeg.ts";

const FILE = path.join(
  "samples/recordings/a-made-up-recording",
  "made-up-recording.mp3",
);
const SAMPLE_RATE = 44_100;
const SECONDS = 20;

const sound = new Float32Array(SAMPLE_RATE * SECONDS);
const noise = random(7);

addWind();
for (const start of [1.8, 9.4, 10.6, 17.2]) addChirps(start);
addThreeNoteCall(5, 0.3);
addThreeNoteCall(13, 0.12);
addTrill(15);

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
    "80k",
    "-metadata",
    "title=Synthetic test sound",
    "-y",
    FILE,
  ],
  new Uint8Array(sound.buffer),
);
console.log(`Saved ${FILE}.`);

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
  [2500, 2100, 1750].forEach((pitch, i) => {
    const slide = (part: number) => pitch * (1 - 0.03 * part);
    addNote(start + i * 0.48, 0.38, volume, slide);
    addNote(start + i * 0.48, 0.38, volume / 12, (part) => 2 * slide(part));
  });
}

/** A run of pulses too quick to count, each falling in pitch. */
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

/** One note that fades in and out, its pitch given at each part of it from 0 to 1. */
function addNote(
  start: number,
  length: number,
  volume: number,
  pitchAt: (part: number) => number,
) {
  const count = Math.round(length * SAMPLE_RATE);
  let turn = 0;
  for (let i = 0; i < count; i++) {
    const part = i / count;
    turn += (2 * Math.PI * pitchAt(part)) / SAMPLE_RATE;
    sound[Math.round(start * SAMPLE_RATE) + i] +=
      volume * Math.sin(Math.PI * part) ** 2 * Math.sin(turn);
  }
}
