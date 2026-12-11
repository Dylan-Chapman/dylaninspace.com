/** How the trip in from the ground fades its parts in and out as it closes in. */

// The faintest stars the close-up shows.
const FAINTEST = 6.5;
const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const fadingOut = (from: number, to: number, value: number) =>
  1 - smoothstep(from, to, value);

/**
 * How far the trip has come from the first panel toward the close-up, from 0
 * to 1, when it draws the sky `zoom` times larger than the first panel and
 * the stage just takes in the close-up's area at `closeUpZoom`. It's
 * measured in how many times larger the sky is drawn, as the trip zooms.
 */
export const towardCloseUp = (zoom: number, closeUpZoom: number) =>
  closeUpZoom <= 1
    ? 1
    : Math.min(1, Math.max(0, Math.log(zoom) / Math.log(closeUpZoom)));

/**
 * How strongly each part of the trip shows as it closes in, from 1 to 0, by
 * how much larger it draws the sky than the first panel does, `zoom`, how
 * far it has come toward the close-up, `nearCloseUp`, and how large the
 * photograph is next to its size from Earth, `photoSize`. The first
 * panel's sky stays until the photograph nearly fills the stage, so it
 * leaves the stage as the trip closes in rather than fading early.
 */
export function strengths(
  zoom: number,
  nearCloseUp: number,
  photoSize: number,
) {
  return {
    lateLandmark: smoothstep(1.8, 2.6, zoom),
    closeUpNames: smoothstep(0.6, 0.95, nearCloseUp),
    starsOverPhotograph: fadingOut(0.05, 0.3, photoSize),
    frame: fadingOut(0.6, 0.95, photoSize),
    sky: fadingOut(0.9, 1, photoSize),
  };
}

// How much of a name the photograph can cut off before it's gone: chosen by
// eye, so a name fades as it slides under the frame rather than showing cut.
const CUT_OFF = 0.25;

/** How strongly a name shows when the photograph's frame cuts off `share` of it, from 0 to 1. */
export const clearOfPhotograph = (share: number) =>
  fadingOut(0, CUT_OFF, share);

/**
 * The faintest stars the trip shows, `nearCloseUp` of the way from the
 * first panel to the close-up: from the panel's faintest to the close-up's.
 */
export const faintestAt = (nearCloseUp: number, panelFaintest: number) =>
  panelFaintest + (FAINTEST - panelFaintest) * nearCloseUp;
