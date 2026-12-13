/** How long a galaxy's light has traveled to us, worked out from its redshift. */

// Planck 2018's Hubble constant, in km/s per megaparsec, and its share of
// matter in a flat universe, with dark energy making up the rest.
const HUBBLE = 67.7;
const MATTER = 0.31;
// The Hubble time in years: a megaparsec in kilometers over a year in
// seconds, divided by the Hubble constant.
const HUBBLE_TIME = 977.8e9 / HUBBLE;
const STEPS = 100;

/**
 * How many years ago a galaxy at redshift `z` sent the light that reaches us
 * now, which is also how far that light has come, in light-years.
 */
export function lightTravelYears(z: number) {
  const slowing = (at: number) =>
    1 / ((1 + at) * Math.sqrt(MATTER * (1 + at) ** 3 + 1 - MATTER));
  // Simpson's rule, which is exact to well under a percent at these steps.
  const step = z / STEPS;
  let sum = slowing(0) + slowing(z);
  for (let i = 1; i < STEPS; i++) sum += (i % 2 ? 4 : 2) * slowing(i * step);
  return (HUBBLE_TIME * sum * step) / 3;
}
