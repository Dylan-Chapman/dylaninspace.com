/** What a galaxy's redshift says about how long its light has traveled, and how large it is. */

// Planck 2018's Hubble constant, in km/s per megaparsec, and its share of
// matter in a flat universe, with dark energy making up the rest.
const HUBBLE = 67.7;
const MATTER = 0.31;
// The Hubble time in years: a megaparsec in kilometers over a year in
// seconds, divided by the Hubble constant.
const HUBBLE_TIME = 977.8e9 / HUBBLE;
const STEPS = 100;

const expansion = (at: number) =>
  Math.sqrt(MATTER * (1 + at) ** 3 + 1 - MATTER);

/** The integral of `f` from 0 to `z`, by Simpson's rule, which is exact to well under a percent at these steps. */
function integral(f: (at: number) => number, z: number) {
  const step = z / STEPS;
  let sum = f(0) + f(z);
  for (let i = 1; i < STEPS; i++) sum += (i % 2 ? 4 : 2) * f(i * step);
  return (sum * step) / 3;
}

/**
 * How many years ago a galaxy at redshift `z` sent the light that reaches us
 * now, which is also how far that light has come, in light-years.
 */
export function lightTravelYears(z: number) {
  return HUBBLE_TIME * integral((at) => 1 / ((1 + at) * expansion(at)), z);
}

/** How many light-years across a galaxy at redshift `z` is that spans `arcminutes` on the sky. */
export function lightYearsAcross(arcminutes: number, z: number) {
  // How far away it was when it sent the light we see now.
  const thenAway =
    (HUBBLE_TIME * integral((at) => 1 / expansion(at), z)) / (1 + z);
  return ((arcminutes / 60) * Math.PI * thenAway) / 180;
}
