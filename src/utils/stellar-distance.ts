/** How well Gaia measured a parallax and whether a stellar distance applies. */
import type { StarDetails } from "./stars";

export const MEASURED_ROUGHLY = 3;

export const parallaxStrength = ({ parallax, parallaxError }: StarDetails) =>
  parallax !== undefined && parallaxError ? parallax / parallaxError : 0;

const BEYOND = new Set(
  "G GiG G? EmG SBG rG QSO Q? AGN AG? Sy1 Sy2 SyG LIN Bla BLL BL? Bz?".split(
    " ",
  ),
);

// A single survey can mistake a star for a galaxy. A measurable parallax
// puts it close enough to cast doubt on that identification.
export function galaxyStatus(details: StarDetails) {
  if (!details.kind || !BEYOND.has(details.kind)) return undefined;
  if (parallaxStrength(details) >= MEASURED_ROUGHLY) return "conflicting";
  return details.kind.endsWith("?") ? "possible" : "confirmed";
}
