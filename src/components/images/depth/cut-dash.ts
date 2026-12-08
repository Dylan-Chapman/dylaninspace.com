/** Cuts a dash of a chosen star's distance line where it comes too close to the star's ring. */

/** One end of a dash on the stage, in pixels, with how far it reaches either side of the line. */
export interface DashEnd {
  x: number;
  y: number;
  half: number;
}

// A piece left over from cutting that's shorter than this, in pixels of the
// screen, is dropped, so the ring isn't surrounded by specks.
const SHORTEST_PIECE = 4;

/**
 * The pieces of a dash that stay more than `reach` pixels from the star: the
 * whole dash, none of it, or one piece on either side of the star. A new
 * end's width follows the dash's taper between its two ends.
 *
 * The distance line runs through the star, so each point of a dash is
 * measured by how far along the line it is from the star, and the cut is
 * where that distance is `reach`.
 */
export function cutAtRing(
  from: DashEnd,
  to: DashEnd,
  star: { x: number; y: number },
  reach: number,
): [DashEnd, DashEnd][] {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  if (!length) return [[from, to]];
  const [dx, dy] = [(to.x - from.x) / length, (to.y - from.y) / length];
  const start = (from.x - star.x) * dx + (from.y - star.y) * dy;
  const end = start + length;
  if (end <= -reach || start >= reach) return [[from, to]];

  const at = (distance: number): DashEnd => {
    const share = (distance - start) / length;
    return {
      x: from.x + dx * (distance - start),
      y: from.y + dy * (distance - start),
      half: from.half + (to.half - from.half) * share,
    };
  };
  const pieces: [DashEnd, DashEnd][] = [];
  if (-reach - start >= SHORTEST_PIECE) pieces.push([from, at(-reach)]);
  if (end - reach >= SHORTEST_PIECE) pieces.push([at(reach), to]);
  return pieces;
}
