/**
 * How the reader travels from Earth toward an object `nebula` light-years
 * away. How far along the way they are runs from 0 at Earth to 1 as close as
 * they can come, and is paced so that travel is slow near Earth, where the
 * nearest stars are, as well as near the photograph.
 */

// Closer to Earth than this, in light-years, the reader counts as at Earth.
export const NEAR_EARTH = 5;

// The photograph is shown at most this many times larger than from Earth,
// which for the Rosette is about 380 light-years from it. Much closer and it
// turns to blur.
const MOST_MAGNIFIED = 12;
// Each step brings the photograph a share of the way closer and takes the
// reader a share further from a point this share of the way behind Earth.
// Paced by the photograph alone, the first turn of the wheel would pass every
// star within about 300 light-years of the Rosette's 4,600 at once. Counted
// from Earth itself, leaving Earth would take forever.
const BEHIND_EARTH = 0.2;
// Dragging moves the stars this share of the way to the photograph ahead of
// the reader as far as the pointer moves. Nearer stars pass faster than the
// pointer, and the photograph more slowly. As the reader comes closer, these
// stars are a larger part of the way that's left, so the photograph moves
// faster, until it keeps up with the pointer itself.
const KEEPING_UP = 0.05;
// A pinch travels this share of the way to the photograph each time the
// fingers spread twice as far apart, so the whole way takes a dozen or two
// pinches. Near the photograph, that would make it grow suddenly, so there
// each pinch makes it grow PINCH_GROWTH times instead.
const PINCH_TRAVEL = 0.05;
const PINCH_GROWTH = 1.3;

export type Travel = ReturnType<typeof travelFor>;

export function travelFor(nebula: number) {
  const behind = BEHIND_EARTH * nebula;
  const closest = nebula * (1 - 1 / MOST_MAGNIFIED);
  const pace = (lightYears: number) =>
    Math.log((lightYears + behind) / (nebula - lightYears));
  const wholeWay = pace(closest) - pace(0);

  const lightYearsFromEarth = (along: number) => {
    const ratio = Math.exp(pace(0) + along * wholeWay);
    return (nebula * ratio - behind) / (1 + ratio);
  };
  const alongAt = (lightYears: number) =>
    (pace(Math.min(closest, Math.max(0, lightYears))) - pace(0)) / wholeWay;

  // Pinches are counted from Earth, so travel is the same however the reader
  // got where they are.
  const steadily = PINCH_TRAVEL * nebula;
  const growing = Math.log(PINCH_GROWTH);
  const slowFrom = nebula - steadily / growing;
  const pinchesTo = (lightYears: number) =>
    lightYears <= slowFrom
      ? lightYears / steadily
      : slowFrom / steadily +
        Math.log((nebula - slowFrom) / (nebula - lightYears)) / growing;
  const pinchedTo = (pinches: number) =>
    pinches <= slowFrom / steadily
      ? pinches * steadily
      : nebula -
        (nebula - slowFrom) *
          Math.exp(-(pinches - slowFrom / steadily) * growing);

  // Seen from the side, things pass more slowly the further away they are,
  // so the photograph moves at the share of the pointer's speed that the
  // stars keeping up with it are of the distance left to the photograph.
  const dragSpeed = (along: number) => {
    const left = nebula - lightYearsFromEarth(along);
    return Math.min(KEEPING_UP * nebula, left) / left;
  };

  return {
    /** How far from Earth the reader can come, in light-years. */
    closest,
    /** The whole way from Earth to `closest`, in the steps that scrolling and the keys travel by. */
    wholeWay,
    lightYearsFromEarth,
    alongAt,
    /** How many pinches travel from Earth to a distance, and back. */
    pinchesTo,
    pinchedTo,
    /** How fast the photograph moves when dragging, as a share of the pointer's speed. */
    dragSpeed,
  };
}
