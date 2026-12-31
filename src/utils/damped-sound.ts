/** Turns down parts of a sound, a short overlapping stretch at a time. */
import { inAll, sharesOf, type Patch } from "./damping.ts";
import { fourierTransform } from "./fourier-transform.ts";
import { heightOfFrequency } from "./frequency-scale.ts";

// About a twelfth of a second at 48 kHz, long enough to separate a low hum
// from what's just above it.
const WINDOW = 4096;
const STEP = WINDOW / 4;
// The windows fade each stretch in and out twice, and add up to this where
// four of them overlap.
const OVERLAP = 2;

/**
 * A copy of one or two channels with the patches turned down. Anything outside
 * them stays exactly as it was. `already` is what was turned down in the sound
 * before, and is undone.
 */
export function dampedSound(
  channels: Float32Array[],
  sampleRate: number,
  patches: Patch[],
  already: Patch[] = [],
): Float32Array<ArrayBuffer>[] {
  const { length } = channels[0];
  const changeAt = changes(patches, already, sampleRate, length / sampleRate);
  const damped = channels.map((channel) => new Float32Array(channel));
  for (let start = STEP - WINDOW; start < length; start += STEP) {
    const change = changeAt((start + WINDOW / 2) / sampleRate);
    if (!change) continue;
    // Both channels fit in one transform, since they change by the same amount.
    const parts = [stretchFrom(channels[0], start), new Float32Array(WINDOW)];
    if (channels[1]) parts[1] = stretchFrom(channels[1], start);
    const [real, imaginary] = parts;
    fourierTransform(real, imaginary);
    for (let bin = 0; bin < WINDOW; bin++) {
      // The upper half mirrors the lower one.
      const by = change[Math.min(bin, WINDOW - bin)];
      real[bin] *= by;
      imaginary[bin] *= by;
    }
    fourierTransform(imaginary, real);
    damped.forEach((channel, i) => addStretch(channel, parts[i], start));
  }
  return damped;
}

/** Returns how to find what to multiply each frequency by, to get what has to be added to the sound at a time, if anything. */
function changes(
  patches: Patch[],
  already: Patch[],
  sampleRate: number,
  seconds: number,
) {
  const heights = Array.from({ length: WINDOW / 2 + 1 }, (_, bin) =>
    heightOfFrequency((bin * sampleRate) / WINDOW),
  );
  const strengths = (some: Patch[]) =>
    some.map((patch) => {
      const { atTime, atHeight } = sharesOf(patch, seconds);
      const byBin = heights.map((height) => patch.decibels * atHeight(height));
      return { atTime, byBin };
    });
  const [wanted, before] = [strengths(patches), strengths(already)];

  let last: { shares: string; change: number[] } | undefined;
  return (time: number) => {
    const now = (some: typeof wanted) =>
      some
        .map(({ atTime, byBin }) => ({ share: atTime(time), byBin }))
        .filter(({ share }) => share > 0);
    const [down, undone] = [now(wanted), now(before)];
    if (down.length + undone.length === 0) return undefined;
    // Between its fades a patch stays the same for many stretches in a row.
    const shares = [...wanted, ...before]
      .map(({ atTime }) => atTime(time))
      .join();
    if (last?.shares === shares) return last.change;
    const total = (some: typeof down, bin: number) =>
      inAll(some.map(({ share, byBin }) => share * byBin[bin]));
    const change = heights.map(
      (_, bin) => 10 ** ((total(undone, bin) - total(down, bin)) / 20) - 1,
    );
    last = { shares, change };
    return change;
  };
}

const fadeInAndOut = Float32Array.from({ length: WINDOW }, (_, i) =>
  Math.sin((Math.PI * (i + 0.5)) / WINDOW),
);

/** The samples in a stretch, with silence past the sound's ends. */
function stretchFrom(channel: Float32Array, start: number) {
  return fadeInAndOut.map((fade, i) => fade * (channel[start + i] ?? 0));
}

function addStretch(
  channel: Float32Array,
  stretch: Float32Array,
  start: number,
) {
  const from = Math.max(0, -start);
  const to = Math.min(WINDOW, channel.length - start);
  for (let i = from; i < to; i++)
    channel[start + i] += (stretch[i] * fadeInAndOut[i]) / (WINDOW * OVERLAP);
}
