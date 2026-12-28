/** The fixed parts of how light falls on the landscape, for the moving drawing and the still one. */
import type { Angles, Point } from "./camera";
import { LOOK } from "./look";

export const CREST_CONTRAST = 4;
/** Quieter than this, a sound fades out. It would otherwise show as a square, the shape of a single measurement. */
export const FULLY_HEARD = 0.07;
/** How much of the lamp's light every slope gets seen from overhead, where only brightness can show how loud a sound is. */
export const SHINE_FROM_ABOVE = 0.8;
export const RIM = 0.15;
/** How fast brightness levels off, so the loudest sounds keep their shape rather than turn flat white. */
export const LEVELS_OFF = 2.2;
/** In how many directions to look for a ridge's edge. */
export const EDGE_DIRECTIONS = 12;
/** How far the surface has to drop away behind a ridge for a faint outline and for a full one. */
export const DROP = { faint: 0.03, full: 0.35 };
export const QUIET_CURVE = 2 ** (1 - 2 * LOOK.quietSounds);
export const HIGHS_LIFT = 0.6 * LOOK.highs;
/** Sounds are fully cool below the first loudness and not at all above the second. */
export const COOL_BETWEEN = [0.1, 0.8] as const;

/** Which way the lamp is from the landscape. It stays in place around the reader as the landscape turns. */
export function wayToLamp({ turn }: Angles): Point {
  const around = turn + Math.PI - (LOOK.lampFrom * Math.PI) / 180;
  const level = Math.sqrt(1 - LOOK.lampHeight ** 2);
  return [Math.sin(around) * level, LOOK.lampHeight, Math.cos(around) * level];
}

/** Which way the reader is from the landscape. */
export const wayToReader = ({ turn, tilt }: Angles): Point => [
  Math.sin(turn) * Math.cos(tilt),
  Math.sin(tilt),
  Math.cos(turn) * Math.cos(tilt),
];
