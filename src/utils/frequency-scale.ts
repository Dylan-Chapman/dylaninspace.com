/** Where a frequency goes on a spectrogram, from its bottom edge at 0 to its top edge at 1. */

// Below this is mostly rumble that small speakers can't play, and few sounds outdoors are above the top.
export const LOWEST_HERTZ = 50;
export const HIGHEST_HERTZ = 16_000;

// The mel scale, which spaces frequencies about as far apart as they sound. On
// an even scale birdsong would be squeezed into the lower third, and on a scale
// of octaves the wind would fill half the height.
const mels = (hertz: number) => 2595 * Math.log10(1 + hertz / 700);
const hertzOfMels = (mel: number) => 700 * (10 ** (mel / 2595) - 1);

const lowest = mels(LOWEST_HERTZ);
const highest = mels(HIGHEST_HERTZ);

export const heightOfFrequency = (hertz: number) =>
  (mels(hertz) - lowest) / (highest - lowest);

export const frequencyAtHeight = (height: number) =>
  hertzOfMels(lowest + height * (highest - lowest));
