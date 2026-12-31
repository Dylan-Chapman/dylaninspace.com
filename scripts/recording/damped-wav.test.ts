import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { wavOf } from "../../src/utils/wav";
import { dampedWav } from "./damped-wav";

const RATE = 48_000;
const HEADER_BYTES = 44;
const hasFfmpeg = ["ffmpeg", "ffprobe"].every(
  (program) => !spawnSync(program, ["-version"]).error,
);

it.skipIf(!hasFfmpeg)(
  "keeps a mono recording in mono, and as loud as it was outside the patches",
  () => {
    const bird = Float32Array.from(
      { length: RATE },
      (_, i) => 0.25 * Math.sin((2 * Math.PI * 4000 * i) / RATE),
    );
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), "damped-wav-"));
    const source = path.join(folder, "mono.wav");
    fs.writeFileSync(source, wavOf([bird], RATE));
    const hum = { from: 0, to: 1, low: 50, high: 500, decibels: 10, fade: 0.5 };
    const damped = dampedWav(source, ["-i", source], [hum]);
    fs.rmSync(folder, { recursive: true });

    const samples = new Float32Array(damped.buffer.slice(HEADER_BYTES));
    expect(samples.length).toBe(bird.length);
    const middle = samples.subarray(RATE / 4, RATE / 2);
    expect(Math.max(...middle)).toBeCloseTo(0.25, 2);
  },
);
