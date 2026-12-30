/** How to draw each sky, how large its picture is and how it fits behind a landscape. */
import type { SkyName } from "@/utils/recording-skies";
import { duskSky } from "./dusk-sky";
import { mistSky } from "./mist-sky";
import { NIGHT_SKY_SIZE, nightSky } from "./night-sky";
import { SOFT_SKY_SIZE } from "./soft-sky-size";

interface SkyDrawing {
  draw: () => string;
  size: { width: number; height: number };
  /** `own-size` keeps stars the same size on a recording's page as in its viewer. `fill` keeps a glow low in the sky behind the landscape, however large the space is. */
  fit: "own-size" | "fill";
}

export const SKY_PICTURES: Record<SkyName, SkyDrawing> = {
  night: { draw: nightSky, size: NIGHT_SKY_SIZE, fit: "own-size" },
  dusk: { draw: duskSky, size: SOFT_SKY_SIZE, fit: "fill" },
  mist: { draw: mistSky, size: SOFT_SKY_SIZE, fit: "fill" },
};
