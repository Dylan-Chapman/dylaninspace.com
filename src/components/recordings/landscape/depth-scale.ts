/** Turns differences in the depths WebGL stores into distances. */

/** What a difference in depth is multiplied by, along with the square of how far away it is, to get a distance. */
export function depthScaleOf(camera: Float32Array) {
  const depth = [camera[2], camera[6], camera[10]];
  const away = [camera[3], camera[7], camera[11]];
  // Any one of the three is 0 from some angle, so the ratio uses them all.
  const ratio =
    depth.reduce((sum, value, i) => sum + value * away[i], 0) /
    away.reduce((sum, value) => sum + value * value, 0);
  return 2 / Math.abs(camera[14] - ratio * camera[15]);
}
