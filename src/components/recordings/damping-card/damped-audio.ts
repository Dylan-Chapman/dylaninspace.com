/** Plays a recording with other damping than its file has, in place of that file. */
import type { Patch } from "@/utils/damping";
import type { Sound } from "./damping-worker";

const SAMPLE_RATE = 48_000;

/** `already` is what was turned down in the file. Returns how to choose the patches to hear. */
export function dampedAudio(audio: HTMLAudioElement, already: Patch[]) {
  const file = audio.src;
  const keyOf = (patches: Patch[]) => JSON.stringify(patches);
  const unchanged = keyOf(already);
  let worker: Promise<Worker> | undefined;
  let wanted = unchanged;
  let playing = unchanged;
  let working: Promise<void> | undefined;
  /** The last version worked out, kept so comparing it with the file is quick. */
  let last: { patches: string; address: string } | undefined;

  async function startWorker() {
    const encoded = await (await fetch(file)).arrayBuffer();
    const context = new OfflineAudioContext(1, 1, SAMPLE_RATE);
    const decoded = await context.decodeAudioData(encoded);
    const sound: Sound = {
      channels: Array.from(
        { length: Math.min(2, decoded.numberOfChannels) },
        (_, channel) => decoded.getChannelData(channel),
      ),
      sampleRate: SAMPLE_RATE,
      already,
    };
    const started = new Worker(
      new URL("./damping-worker.ts", import.meta.url),
      {
        type: "module",
      },
    );
    started.postMessage(sound);
    document.addEventListener("astro:after-swap", () => started.terminate(), {
      once: true,
    });
    return started;
  }

  async function wavWith(patches: Patch[]) {
    const ready = await (worker ??= startWorker());
    return new Promise<Blob>((resolve, reject) => {
      ready.onmessage = ({ data }) => resolve(data);
      ready.onerror = () => reject(new Error("The damping couldn't be heard."));
      ready.postMessage(patches);
    });
  }

  /** Changes what plays without moving in time. */
  async function play(address: string) {
    const [time, wasPlaying] = [audio.currentTime, !audio.paused];
    audio.pause();
    audio.src = address;
    audio.currentTime = time;
    if (!wasPlaying) return;
    // Pausing first lets the player see one stop and one start.
    await new Promise((loaded) =>
      audio.addEventListener("loadedmetadata", loaded, { once: true }),
    );
    await audio.play();
  }

  async function addressOf(patches: string) {
    if (patches === unchanged) return file;
    if (last?.patches === patches) return last.address;
    const wav = await wavWith(JSON.parse(patches));
    if (last) URL.revokeObjectURL(last.address);
    last = { patches, address: URL.createObjectURL(wav) };
    return last.address;
  }

  /** Works out one version at a time, and skips any asked for and replaced meanwhile. */
  async function catchUp() {
    while (playing !== wanted) {
      const next = wanted;
      const address = await addressOf(next);
      playing = next;
      await play(address);
    }
  }

  return async (patches: Patch[]) => {
    wanted = keyOf(patches);
    working ??= catchUp().finally(() => (working = undefined));
    await working;
  };
}
