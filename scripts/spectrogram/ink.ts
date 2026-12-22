/** Turns how strong each sound is into how dark to print it, from 0 for bare paper to 1 for full ink. */

// The share of the grid that stays bare paper: about how much of a recording
// outdoors is only its steady background.
const BARE_PAPER = 0.5;
// Full ink starts a little under the loudest moment, so one click or bump
// doesn't leave everything else pale.
const FULL_INK = 0.9997;
// Tuned by eye so the background's texture is faint and quiet calls still show.
const CONTRAST = 1.4;
// Recordings and hearing both lose anything this far below full volume.
const SILENCE_DECIBELS = -120;

/**
 * The ink for each sound. Full ink is set by the loudest of the
 * `aboveRumble` sounds, or by the loudest of them all without it.
 */
export function inkFor(power: Float32Array, aboveRumble = power): Float32Array {
  const levels = power.map(decibels);
  const quiet = levelAt(levels, BARE_PAPER);
  const range = levelAt(aboveRumble.map(decibels), FULL_INK) - quiet;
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
