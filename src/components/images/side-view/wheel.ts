/** Works out how far a drag turns something held like a steering wheel. */

interface Spot {
  x: number;
  y: number;
}

/**
 * How many degrees clockwise a finger moving `from` one spot `to` another
 * turns a wheel around `middle`. Closer to the middle than `steadyWithin`,
 * where a tiny movement would spin the wheel, it turns less and less.
 */
export function wheelTurned(
  from: Spot,
  to: Spot,
  middle: Spot,
  steadyWithin: number,
) {
  const [x1, y1] = [from.x - middle.x, from.y - middle.y];
  const [x2, y2] = [to.x - middle.x, to.y - middle.y];
  const across = x1 * y2 - y1 * x2;
  const along = x1 * x2 + y1 * y2;
  const nearest = Math.min(Math.hypot(x1, y1), Math.hypot(x2, y2));
  const steadied = Math.min(nearest / steadyWithin, 1) ** 2;
  return ((Math.atan2(across, along) * 180) / Math.PI) * steadied;
}
