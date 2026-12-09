/**
 * Moving positions from the J2000 coordinates a plate solve and the star
 * catalogs use to those of 1875, the equinox the constellations' borders
 * were drawn in. Over 125 years the equinox moves almost 2°, enough to put a
 * star near a border in the wrong constellation.
 */

const RADIANS = Math.PI / 180;
const ARCSECONDS = RADIANS / 3600;

// Julian centuries from J2000 back to the start of 1875 (B1875.0), for the
// IAU 1976 precession angles.
const T = (2405889.25855 - 2451545) / 36525;
const zeta =
  (2306.2181 * T + 0.30188 * T ** 2 + 0.017998 * T ** 3) * ARCSECONDS;
const z = (2306.2181 * T + 1.09468 * T ** 2 + 0.018203 * T ** 3) * ARCSECONDS;
const theta =
  (2004.3109 * T - 0.42665 * T ** 2 - 0.041833 * T ** 3) * ARCSECONDS;

// The rotation from J2000 to 1875.
const [cZ, sZ] = [Math.cos(zeta), Math.sin(zeta)];
const [cz, sz] = [Math.cos(z), Math.sin(z)];
const [cT, sT] = [Math.cos(theta), Math.sin(theta)];
const to1875 = [
  [cZ * cT * cz - sZ * sz, -sZ * cT * cz - cZ * sz, -sT * cz],
  [cZ * cT * sz + sZ * cz, -sZ * cT * sz + cZ * cz, -sT * sz],
  [cZ * sT, -sZ * sT, cT],
];

function rotate(matrix: number[][], ra: number, dec: number): [number, number] {
  const a = ra * RADIANS;
  const d = dec * RADIANS;
  const v = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  const [x, y, w] = matrix.map(
    (row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2],
  );
  const turned = Math.atan2(y, x) / RADIANS;
  return [
    ((turned % 360) + 360) % 360,
    Math.asin(Math.min(1, Math.max(-1, w))) / RADIANS,
  ];
}

/** A J2000 position, in degrees, in the coordinates of 1875. */
export const toEquinox1875 = (ra: number, dec: number) =>
  rotate(to1875, ra, dec);
