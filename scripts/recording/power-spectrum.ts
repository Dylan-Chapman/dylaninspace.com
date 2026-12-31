/** How strong each frequency is in a short stretch of sound, from its Fourier transform. */
import { fourierTransform } from "../../src/utils/fourier-transform.ts";

/**
 * The power at evenly spaced frequencies, from zero to half the sample rate, in
 * a stretch whose length is a power of two. A sine wave at full volume has a
 * power of 1 at its own frequency.
 */
export function powerSpectrum(samples: Float32Array): Float32Array {
  const size = samples.length;
  if (size < 2 || !Number.isInteger(Math.log2(size))) {
    throw new Error(`The length must be a power of two, not ${size}.`);
  }
  const window = hannWindow(size);
  const real = samples.map((sample, i) => sample * window[i]);
  const imaginary = new Float32Array(size);
  fourierTransform(real, imaginary);
  // The window's average is a half, and a sine's strength is split between its frequency and the mirrored half left out here.
  const fullVolume = (size / 4) ** 2;
  return Float32Array.from(
    { length: size / 2 + 1 },
    (_, bin) => (real[bin] ** 2 + imaginary[bin] ** 2) / fullVolume,
  );
}

const windows = new Map<number, Float32Array>();

/** Fades a stretch in and out, so that cutting it from the sound doesn't add frequencies that aren't there. */
function hannWindow(size: number) {
  let window = windows.get(size);
  if (!window) {
    window = Float32Array.from(
      { length: size },
      (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size),
    );
    windows.set(size, window);
  }
  return window;
}
