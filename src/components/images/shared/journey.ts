/** Works out how a view of the photograph moves smoothly from one look at it to another. */

/** What the viewer looks at: the point of the photograph in the middle of the stage, at `scale` CSS pixels per file pixel. */
export interface Look {
  x: number;
  y: number;
  scale: number;
}

// How strongly a long journey pulls back before closing in. Tuned by eye,
// lower than the 1.4 van Wijk and Nuij suggest, for a calmer move.
const PULL_BACK = 1.2;

/**
 * The way from one look to another. When one is a closer look at part of the
 * other, it dives straight there. Otherwise it pulls back and closes in
 * again, so the reader sees where they're going. `at` takes how far through
 * it is, from 0 to 1.
 */
export function journeyBetween(from: Look, to: Look, stageWidth: number) {
  const [w0, w1] = [stageWidth / from.scale, stageWidth / to.scale];
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const distance = Math.hypot(dx, dy);
  const { length, along } =
    distance <= Math.abs(w0 - w1) * 0.75
      ? dive(w0, w1)
      : pullBack(w0, w1, distance);

  return {
    /** How far it goes, counting both moving and zooming, as van Wijk and Nuij measure it. */
    length,
    at(through: number): Look {
      const { moved, width } = along(length * through);
      return {
        x: from.x + dx * moved,
        y: from.y + dy * moved,
        scale: stageWidth / width,
      };
    },
  };
}

// Zooms around one point that stays still on the stage, so the move and the
// zoom read as a single motion.
function dive(w0: number, w1: number) {
  const length = Math.abs(Math.log(w1 / w0)) / PULL_BACK;
  const way = Math.sign(w1 - w0);
  return {
    length,
    along(s: number) {
      const width = w0 * Math.exp(way * PULL_BACK * s);
      return { moved: way ? (width - w0) / (w1 - w0) : 1, width };
    },
  };
}

// The smoothest way between two distant looks, after van Wijk and Nuij (2003).
function pullBack(w0: number, w1: number, distance: number) {
  const squared = PULL_BACK ** 2;
  const reach = squared ** 2 * distance ** 2;
  const slope = (width: number, sign: 1 | -1) =>
    Math.asinh(
      -(w1 ** 2 - w0 ** 2 + sign * reach) / (2 * width * squared * distance),
    );
  const [r0, r1] = [slope(w0, 1), slope(w1, -1)];
  return {
    length: (r1 - r0) / PULL_BACK,
    along(s: number) {
      const r = PULL_BACK * s + r0;
      return {
        moved:
          (w0 / (squared * distance)) *
          (Math.cosh(r0) * Math.tanh(r) - Math.sinh(r0)),
        width: (w0 * Math.cosh(r0)) / Math.cosh(r),
      };
    },
  };
}
