/** How the trip in from the ground fades its parts in and out as it closes in. */

// Each magnitude fainter the trip shows for each tenfold it closes in,
// matched to how the close-up shows more stars than the first panel.
const FAINTER_PER_TENFOLD = 1.5;
const FAINTEST = 6.5;
const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const fadingOut = (from: number, to: number, value: number) =>
  1 - smoothstep(from, to, value);

/**
 * How strongly each part of the trip shows as it closes in, from 1 to 0, by
 * how much larger it draws the sky than the first panel does, `zoom`, and
 * how large the photograph is next to its size from Earth, `photoSize`. The
 * panel's names, lines and compass points go first, then the landmark that
 * "Finding it" starts from, then the stars as the photograph takes over.
 */
export function strengths(zoom: number, photoSize: number) {
  return {
    compass: fadingOut(1.2, 1.8, zoom),
    names: fadingOut(1.6, 3, zoom),
    landmark: fadingOut(4, 8, zoom),
    lateLandmark: smoothstep(1.8, 2.6, zoom) * fadingOut(4, 8, zoom),
    others: fadingOut(1.5, 3, zoom),
    patterns: fadingOut(2, 5, zoom),
    figure: fadingOut(5, 14, zoom),
    photograph: smoothstep(0.03, 0.3, photoSize),
    starsOverPhotograph: fadingOut(0.05, 0.3, photoSize),
    starsAround: fadingOut(0.5, 0.95, photoSize),
    frame: fadingOut(0.6, 0.95, photoSize),
    sky: fadingOut(0.9, 1, photoSize),
  };
}

/** The faintest stars the trip shows when it draws the sky `zoom` times larger than the first panel. */
export const faintestAt = (zoom: number, panelFaintest: number) =>
  Math.min(FAINTEST, panelFaintest + FAINTER_PER_TENFOLD * Math.log10(zoom));
