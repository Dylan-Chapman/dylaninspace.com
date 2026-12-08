/** How the reader travels from Earth toward an object `nebula` light-years away. */

// Closer to Earth than this, in light-years, the reader counts as at Earth.
export const NEAR_EARTH = 5;

// The photograph is shown at most this many times larger than from Earth;
// any closer and it turns to blur.
const MOST_MAGNIFIED = 12;
// Steps are paced from a point this share of the way behind Earth. Paced from
// the photograph, the first turn of the wheel would pass every star near
// Earth at once; paced from Earth, leaving it would take forever.
const BEHIND_EARTH = 0.2;
// Dragging moves the stars this share of the way to the photograph as far as
// the pointer moves, so the photograph itself moves more slowly: at closest,
// six-tenths as fast as the pointer.
const KEEPING_UP = 0.05;
// Each time the fingers spread twice as far apart, a pinch travels this share
// of the way, or near the photograph makes it grow PINCH_GROWTH times, so it
// never grows suddenly.
const PINCH_TRAVEL = 0.05;
const PINCH_GROWTH = 1.3;

export type Travel = ReturnType<typeof travelFor>;

/**
 * Functions that turn how far along the way the reader is into light-years
 * from Earth and back, and that pace pinches and dragging.
 *
 * The way runs from 0 at Earth to 1 as close as the reader can come. It's
 * paced to be slow near Earth's nearest stars and near the photograph.
 */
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

  // Things further away pass more slowly, so the photograph's share of the
  // pointer's speed is the share of the distance left that those stars are.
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
