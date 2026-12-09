// Plate solves the sky tests share. Only tests import them.
import type { PlateSolve } from "@/utils/stars";

/** The sample Rosette's plate solve, for a photograph 4585 by 3475 pixels. */
export const rosette: PlateSolve = {
  CRPIX1: 2292.43372871,
  CRPIX2: 1737.73480086,
  CRVAL1: 97.92418169165579,
  CRVAL2: 5.00152825407398,
  CD1_1: 0.0003338764386829,
  CD1_2: 0.0000686936955502,
  CD2_1: -0.0000687760654167,
  CD2_2: 0.0003339371363531,
};

/**
 * A photograph with north up, `scale` degrees to a pixel, centered on a point.
 */
export const northUp = (
  ra: number,
  dec: number,
  scale: number,
): PlateSolve => ({
  CRPIX1: 500,
  CRPIX2: 500,
  CRVAL1: ra,
  CRVAL2: dec,
  CD1_1: -scale,
  CD1_2: 0,
  CD2_1: 0,
  CD2_2: -scale,
});
