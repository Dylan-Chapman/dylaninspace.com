/** Writing angles on the sky as the page shows them. */

/**
 * Writes angles in one unit chosen for the longest of them, in degrees: whole
 * degrees from 10° ("24°"), tenths of a degree from 1° ("1.6°"), and whole
 * arcminutes below that ("36′").
 */
export function angleWriter(longest: number) {
  if (longest < 1) return (degrees: number) => `${Math.round(degrees * 60)}′`;
  return (degrees: number) =>
    `${degrees >= 10 ? Math.round(degrees) : degrees.toFixed(1)}°`;
}
