/** How to draw each sky, and how large its picture is. */
import type { SkyName } from "@/utils/recording-skies";
import { duskSky, SOFT_SKY_SIZE } from "./dusk-sky";
import { mistSky } from "./mist-sky";
import { NIGHT_SKY_SIZE, nightSky } from "./night-sky";

export const SKY_PICTURES: Record<
  SkyName,
  { draw: () => string; size: { width: number; height: number } }
> = {
  night: { draw: nightSky, size: NIGHT_SKY_SIZE },
  dusk: { draw: duskSky, size: SOFT_SKY_SIZE },
  mist: { draw: mistSky, size: SOFT_SKY_SIZE },
};
