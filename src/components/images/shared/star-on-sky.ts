/** Finds a star by where it is on the sky. */
import { skyToPixel, type PlateSolve, type Stars } from "@/utils/stars";
import type { SkyPoint } from "./group";

/** The star at a point of the sky, or -1 if none is within a pixel of the photograph of it. */
export function starOnSky(
  stars: Pick<Stars, "count" | "x" | "y">,
  solve: PlateSolve,
  { ra, dec }: SkyPoint,
) {
  const [x, y] = skyToPixel(solve, ra, dec);
  let found = -1;
  let best = 1;
  for (let star = 0; star < stars.count; star++) {
    const off = Math.hypot(stars.x[star] - x, stars.y[star] - y);
    if (off < best) [found, best] = [star, off];
  }
  return found;
}
