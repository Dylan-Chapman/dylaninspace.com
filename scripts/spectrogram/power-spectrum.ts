/** How strong each frequency is in a short stretch of sound, from its Fourier transform. */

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

/** The fast Fourier transform (radix 2), in place. */
function fourierTransform(real: Float32Array, imaginary: Float32Array) {
  const size = real.length;
  for (let i = 1, reversed = 0; i < size; i++) {
    let bit = size >> 1;
    for (; reversed & bit; bit >>= 1) reversed ^= bit;
    reversed ^= bit;
    if (i < reversed) {
      [real[i], real[reversed]] = [real[reversed], real[i]];
      [imaginary[i], imaginary[reversed]] = [imaginary[reversed], imaginary[i]];
    }
  }
  for (let half = 1; half < size; half *= 2) {
    for (let k = 0; k < half; k++) {
      const angle = (-Math.PI * k) / half;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      for (let a = k; a < size; a += half * 2) {
        const b = a + half;
        const re = real[b] * cos - imaginary[b] * sin;
        const im = real[b] * sin + imaginary[b] * cos;
        real[b] = real[a] - re;
        imaginary[b] = imaginary[a] - im;
        real[a] += re;
        imaginary[a] += im;
      }
    }
  }
}
