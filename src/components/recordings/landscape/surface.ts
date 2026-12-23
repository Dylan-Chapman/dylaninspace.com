/** How high and how bright a sound stands in the landscape, for the moving drawing and the still one. */

// Keeps faint sounds near the ground.
export const HEIGHT_CURVE = 1.3;
// The landscape slopes to the ground below the first of these frequencies and
// above the second. Wind would otherwise stand as a bright wall along the low
// edge.
export const SLOPES_BELOW = 0.14;
export const SLOPES_ABOVE = 0.98;
export const LIGHT_AT_ENDS = 0.25;
export const FAINTEST_LINE = 0.08;
export const LOUDEST_ADDS = 0.9;

/** How high a sound stands, from its loudness, both from 0 to 1. */
export const heightOf = (loudness: number) => loudness ** HEIGHT_CURVE;

function smoothstep(from: number, to: number, value: number) {
  const share = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return share * share * (3 - 2 * share);
}

/** How much of its height a sound keeps, less toward the landscape's two ends. */
export const endsAt = (frequency: number) =>
  smoothstep(0, SLOPES_BELOW, frequency) *
  smoothstep(1, SLOPES_ABOVE, frequency);

/** How high the tallest ridge stands, from how loud each row of frequencies gets, from 0 to 255 and from the highest down. */
export const tallestRidge = (loudest: Uint8Array) =>
  loudest.reduce((tallest, loud, row) => {
    const frequency = 1 - (row + 0.5) / loudest.length;
    return Math.max(tallest, heightOf(loud / 255) * endsAt(frequency));
  }, 0);

/** How bright a line is through a sound, from 0 to 1. */
export const lightOf = (loudness: number, frequency: number) =>
  (FAINTEST_LINE + LOUDEST_ADDS * loudness) *
  (LIGHT_AT_ENDS + (1 - LIGHT_AT_ENDS) * endsAt(frequency));
