/** The patch of sky to ask the archives about: the photograph and a margin around it. */
import { pixelToSky, type PlateSolve } from "../../src/utils/stars.ts";

// How far past each edge of the photograph to include stars, as a fraction of
// its width and height. Stars just outside it can come into view when the
// 3D view moves the viewpoint sideways.
const MARGIN = 0.05;

export interface SkyPatch {
  /** The patch's edges on the photograph, in pixels. */
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** The right ascension and declination of its corners, in degrees, clockwise from the top left. */
  corners: [number, number][];
  /** The right ascension and declination at the photograph's middle, in degrees. */
  centerRa: number;
  centerDec: number;
  /** How far the farthest corner is from the middle, in degrees. */
  radius: number;
}

export function skyPatch(
  solve: PlateSolve,
  width: number,
  height: number,
): SkyPatch {
  const left = -MARGIN * width;
  const right = (1 + MARGIN) * width;
  const top = -MARGIN * height;
  const bottom = (1 + MARGIN) * height;
  const corners = (
    [
      [left, top],
      [right, top],
      [right, bottom],
      [left, bottom],
    ] as const
  ).map(([x, y]) => pixelToSky(solve, x, y));
  const [centerRa, centerDec] = pixelToSky(solve, width / 2, height / 2);
  const radius = Math.max(
    ...corners.map(([ra, dec]) => degreesApart(centerRa, centerDec, ra, dec)),
  );
  return { left, right, top, bottom, corners, centerRa, centerDec, radius };
}

/** Whether a point on the photograph, in pixels, is inside the patch. */
export function isInside(patch: SkyPatch, x: number, y: number): boolean {
  return (
    x >= patch.left && x <= patch.right && y >= patch.top && y <= patch.bottom
  );
}

/** How far apart two points on the sky are, in degrees. */
export function degreesApart(
  ra1: number,
  dec1: number,
  ra2: number,
  dec2: number,
): number {
  const r = Math.PI / 180;
  const a =
    Math.sin(((dec2 - dec1) * r) / 2) ** 2 +
    Math.cos(dec1 * r) *
      Math.cos(dec2 * r) *
      Math.sin(((ra2 - ra1) * r) / 2) ** 2;
  return (2 * Math.asin(Math.sqrt(a))) / r;
}
