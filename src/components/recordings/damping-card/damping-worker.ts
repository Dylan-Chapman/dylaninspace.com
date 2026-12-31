/** Turns down patches of a recording away from the page, so the page doesn't freeze meanwhile. */
import { dampedSound } from "@/utils/damped-sound";
import type { Patch } from "@/utils/damping";
import { wavOf } from "@/utils/wav";

export interface Sound {
  channels: Float32Array[];
  sampleRate: number;
  /** What was already turned down in it. */
  already: Patch[];
}

let sound: Sound;

/** Takes the sound first, and after that a set of patches at a time, answering each with a WAV. */
addEventListener("message", ({ data }: MessageEvent<Sound | Patch[]>) => {
  if (!Array.isArray(data)) {
    sound = data;
    return;
  }
  const { channels, sampleRate, already } = sound;
  const damped = dampedSound(channels, sampleRate, data, already);
  postMessage(new Blob([wavOf(damped, sampleRate)], { type: "audio/wav" }));
});
