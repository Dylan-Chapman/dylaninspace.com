/** Lets through only the chosen frequencies of a recording as it plays. */
import { frequencyAtHeight } from "@/utils/frequency-scale";
import { isAllFrequencies, type FrequencyRange } from "./frequency-range";

// Four filters in a row fall off by 48 decibels an octave, since wind can be
// 20 decibels louder than everything else. These are the resonances, in
// decibels, that keep the frequencies inside the range at an even loudness.
const RESONANCES = [-5.85, -4.42, -0.92, 8.17];
// Long enough that dragging a handle doesn't click.
const SMOOTHING_SECONDS = 0.03;

/**
 * Returns how to choose the frequencies to hear. The sound goes through the
 * filter only once the reader has chosen some, so nothing changes for a
 * reader who never does.
 */
export function frequencyFilter(audio: HTMLAudioElement) {
  let chosen: FrequencyRange;
  let context: AudioContext | undefined;
  let filterTo: ReturnType<typeof filterFor> | undefined;

  async function hearChosen() {
    if (!context) {
      if (isAllFrequencies(chosen)) return;
      context = new AudioContext();
      audio.addEventListener("play", () => void hearChosen());
      startWithTouch(context);
      closeOnLeaving(context);
    }
    // Sound sent through a context the browser hasn't let start is silent,
    // so the recording is left as it is until the context runs.
    await context.resume();
    filterTo ??= filterFor(context, audio);
    filterTo(chosen);
  }

  return (frequencies: FrequencyRange) => {
    chosen = frequencies;
    void hearChosen();
  };
}

function filterFor(context: AudioContext, audio: HTMLAudioElement) {
  const filters = (type: BiquadFilterType, frequency: number) =>
    RESONANCES.map(
      (Q) => new BiquadFilterNode(context, { type, frequency, Q }),
    );
  const nothingCut = { low: 0, high: context.sampleRate / 2 };
  const lows = filters("highpass", nothingCut.low);
  const highs = filters("lowpass", nothingCut.high);
  [...lows, ...highs, context.destination].reduce<AudioNode>(
    (from, to) => from.connect(to),
    context.createMediaElementSource(audio),
  );

  return ({ low, high }: FrequencyRange) => {
    const cutTo = (nodes: BiquadFilterNode[], hertz: number) => {
      for (const { frequency } of nodes) {
        frequency.setTargetAtTime(
          Math.min(hertz, nothingCut.high),
          context.currentTime,
          SMOOTHING_SECONDS,
        );
      }
    };
    cutTo(lows, low > 0 ? frequencyAtHeight(low) : nothingCut.low);
    cutTo(highs, high < 1 ? frequencyAtHeight(high) : nothingCut.high);
  };
}

/** Safari may let sound start only from the end of a tap or a drag, or from a key, and not while a handle is moving. */
function startWithTouch(context: AudioContext) {
  const events = ["pointerup", "keydown"];
  function start() {
    if (context.state !== "running" && context.state !== "closed") {
      void context.resume();
      return;
    }
    for (const event of events) document.removeEventListener(event, start);
  }
  for (const event of events) document.addEventListener(event, start);
}

/** Browsers allow only a few contexts at once, and going to another page doesn't close one. */
function closeOnLeaving(context: AudioContext) {
  document.addEventListener("astro:after-swap", () => void context.close(), {
    once: true,
  });
}
