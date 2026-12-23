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
// The stars end where all but this share of them have been passed, so a few
// stars with poor distances don't stretch the stars' part of the way.
const STARS_LEFT_AT_END = 0.01;
// Paced by its distance, an object at least this many times as far as the
// stars end, such as a galaxy, would leave them under a quarter of the way,
// passing them in a few turns of the wheel. So the way there passes the
// stars first, then goes on as the way to a nebula does.
const BEYOND_THE_STARS = 4;
// Through the stars, steps are paced from this many light-years behind
// Earth, and each pinch travels STAR_PINCH steps. Chosen by eye so the stars
// pass one by one, near ones as well as far ones, in about 50 turns of the
// wheel.
const STARS_BEHIND_EARTH = 3000;
const STAR_PINCH = 0.25;
// The trip in from the ground takes this many steps, about 20 turns of the
// wheel, or this many pinches, chosen by eye.
const TRIP_STEPS = 1.3;
const TRIP_PINCHES = 7;

export type Travel = ReturnType<typeof travelFor>;

/** How far from Earth the stars end, in light-years, from their distances in order, or 0 with no stars. */
export function whereStarsEnd(sortedDistances: ArrayLike<number>) {
  const last = sortedDistances.length - 1;
  return last < 0
    ? 0
    : sortedDistances[Math.floor((1 - STARS_LEFT_AT_END) * last)];
}

/**
 * Functions that turn how far along the way the reader is into light-years
 * from Earth and back, and that pace pinches and dragging.
 *
 * The way runs from 0 at Earth to 1 as close as the reader can come. It's
 * paced to be slow near Earth's nearest stars and near the photograph.
 * `starsEnd` is how far from Earth the photograph's stars end. With
 * `withTrip`, the way starts before Earth, below 0, with the trip in from
 * the ground, all of it at Earth.
 */
export function travelFor(nebula: number, starsEnd: number, withTrip = false) {
  const behind = BEHIND_EARTH * nebula;
  const closest = nebula * (1 - 1 / MOST_MAGNIFIED);
  const starsPassed =
    starsEnd > 0 && nebula >= BEYOND_THE_STARS * starsEnd ? starsEnd : 0;

  // Steps from Earth, through the stars and then toward the object.
  const throughStars = (lightYears: number) =>
    Math.log((lightYears + STARS_BEHIND_EARTH) / STARS_BEHIND_EARTH);
  const towardObject = (lightYears: number) =>
    Math.log((lightYears + behind) / (nebula - lightYears));
  const starSteps = starsPassed ? throughStars(starsPassed) : 0;
  const pace = (lightYears: number) =>
    lightYears < starsPassed
      ? throughStars(lightYears)
      : starSteps + towardObject(lightYears) - towardObject(starsPassed);
  const wholeWay = pace(closest);
  const start = withTrip ? -TRIP_STEPS / wholeWay : 0;

  const lightYearsFromEarth = (along: number) => {
    if (along <= 0) return 0;
    const steps = along * wholeWay;
    if (steps < starSteps) return STARS_BEHIND_EARTH * Math.expm1(steps);
    const ratio = Math.exp(steps - starSteps + towardObject(starsPassed));
    return (nebula * ratio - behind) / (1 + ratio);
  };
  const alongAt = (lightYears: number) =>
    pace(Math.min(closest, Math.max(0, lightYears))) / wholeWay;

  // Pinches are counted from Earth, so travel is the same however the reader
  // got where they are. Past the stars, they're counted from where the
  // stars end.
  const steadily = PINCH_TRAVEL * nebula;
  const growing = Math.log(PINCH_GROWTH);
  const slowFrom = nebula - steadily / growing;
  const starPinches = starSteps / STAR_PINCH;
  const pinchesFromStars = (lightYears: number) =>
    lightYears <= slowFrom
      ? (lightYears - starsPassed) / steadily
      : (slowFrom - starsPassed) / steadily +
        Math.log((nebula - slowFrom) / (nebula - lightYears)) / growing;
  const pinchesTo = (lightYears: number) =>
    lightYears < starsPassed
      ? throughStars(lightYears) / STAR_PINCH
      : starPinches + pinchesFromStars(lightYears);
  const pinchedTo = (pinches: number) => {
    if (pinches < starPinches)
      return STARS_BEHIND_EARTH * Math.expm1(pinches * STAR_PINCH);
    const fromStars = pinches - starPinches;
    const steady = (slowFrom - starsPassed) / steadily;
    return fromStars <= steady
      ? starsPassed + fromStars * steadily
      : nebula -
          (nebula - slowFrom) * Math.exp(-(fromStars - steady) * growing);
  };

  // The trip's pinches count back from Earth, below 0.
  const pinchesAt = (along: number) =>
    along < 0
      ? (along / start) * -TRIP_PINCHES
      : pinchesTo(lightYearsFromEarth(along));
  const alongAfterPinches = (pinches: number) =>
    pinches < 0
      ? Math.max(start, (pinches / -TRIP_PINCHES) * start)
      : alongAt(pinchedTo(pinches));

  // Things farther away pass more slowly, so the photograph's share of the
  // pointer's speed is the share of the distance left that those stars are.
  const dragSpeed = (along: number) => {
    const left = nebula - lightYearsFromEarth(along);
    return Math.min(KEEPING_UP * nebula, left) / left;
  };

  return {
    /** How far from Earth the reader can come, in light-years. */
    closest,
    /**
     * How far from Earth, in light-years, the way to an object far beyond the
     * stars has passed them, or 0 on the way to anything nearer.
     */
    starsPassed,
    /** The whole way from Earth to `closest`, in the steps that scrolling and the keys travel by. */
    wholeWay,
    /** Where the way starts: before Earth with the trip in from the ground, or else at Earth. */
    start,
    /** How far through the trip a point of the way is, from 0 on the ground to 1 at Earth. */
    tripAt: (along: number) => (start < 0 ? 1 - Math.min(0, along) / start : 1),
    /** The point of the way a point of the trip is at. */
    alongInTrip: (trip: number) => start * (1 - trip),
    lightYearsFromEarth,
    alongAt,
    /**
     * How much of the way to the photograph a point is, and back, counted
     * below 0 through the trip in from the ground. At the same share the
     * photograph is the same size, however far away it's set.
     */
    shareAt: (along: number) =>
      along < 0 ? (along / start) * -1 : lightYearsFromEarth(along) / nebula,
    alongAtShare: (share: number) =>
      share < 0 ? -share * start : alongAt(share * nebula),
    /** How many pinches travel from Earth to a distance, and back. */
    pinchesTo,
    pinchedTo,
    /**
     * How many pinches travel from Earth to a point along the way, and back,
     * counted below 0 through the trip in from the ground.
     */
    pinchesAt,
    alongAfterPinches,
    /** How fast the photograph moves when dragging, as a share of the pointer's speed. */
    dragSpeed,
  };
}
