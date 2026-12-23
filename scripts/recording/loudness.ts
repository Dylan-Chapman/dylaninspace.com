/** Turns how strong each sound is into how loud to draw it, from 0 for the quiet background to 1 for the loudest sounds. */

// The share of the grid that isn't drawn: about how much of a recording
// outdoors is only its steady background.
const BACKGROUND = 0.5;
// The loudest level is a little under the loudest moment, so one click or bump
// doesn't leave everything else faint.
const LOUDEST = 0.9997;
// Tuned by eye so the background's texture is faint and quiet calls still show.
const CONTRAST = 1.4;
// Recordings and hearing both lose anything this far below full volume.
const SILENCE_DECIBELS = -120;

/**
 * The loudness of each sound. The loudest of the `aboveRumble` sounds set
 * where 1 is, or the loudest of them all without it.
 */
export function loudnessFrom(
  power: Float32Array,
  aboveRumble = power,
): Float32Array {
  const levels = power.map(decibels);
  const quiet = levelAt(levels, BACKGROUND);
  const range = levelAt(aboveRumble.map(decibels), LOUDEST) - quiet;
  return levels.map((level) =>
    range > 0
      ? Math.min(1, Math.max(0, (level - quiet) / range)) ** CONTRAST
      : 0,
  );
}

const levelAt = (levels: Float32Array, share: number) =>
  levels.toSorted()[Math.round(share * (levels.length - 1))];

const decibels = (power: number) =>
  Math.max(SILENCE_DECIBELS, 10 * Math.log10(power));
