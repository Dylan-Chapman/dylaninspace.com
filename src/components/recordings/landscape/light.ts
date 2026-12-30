/** The colors of the light on the landscape under each sky. All were matched by eye. */
import type { SkyName } from "@/utils/recording-skies";
import { NIGHT_DARKEST, STARLIGHT } from "@/utils/site-colors";

export interface Light {
  /** The brightest parts: loud sounds, and the line along each ridge. */
  bright: string;
  /** Parts the light only grazes. */
  dim: string;
  /** What quieter sounds turn toward. */
  quiet: string;
  /** Parts no light reaches. */
  shadow: string;
  /** What the far end fades into, and how far, from 0 to 1. */
  haze: { color: string; most: number };
  /** The line for the time being played, where the accent color would be lost on the ridges. */
  playingLine?: string;
}

const starlight: Light = {
  bright: STARLIGHT,
  dim: STARLIGHT,
  quiet: "#99adeb",
  shadow: NIGHT_DARKEST,
  haze: { color: NIGHT_DARKEST, most: 0 },
};

const LIGHTS: Record<SkyName, Light> = {
  night: starlight,
  dusk: {
    bright: "#fbdcb6",
    dim: "#d8693f",
    quiet: "#cf7a72",
    shadow: "#212744",
    haze: { color: "#8c5f70", most: 0.25 },
    playingLine: STARLIGHT,
  },
  mist: {
    bright: "#f0ead8",
    dim: "#8fa28c",
    quiet: "#7f9c98",
    shadow: "#1c2a2c",
    haze: { color: "#8b9c98", most: 0.75 },
  },
};

/** The light under a sky, or on a plain background. */
export const lightUnder = (sky?: SkyName) => (sky ? LIGHTS[sky] : starlight);
