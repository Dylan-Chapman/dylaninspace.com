/** A color along an SVG gradient, from 0 at its start to 1 at its end. */
export const stop = (offset: number, color: string, opacity = 1) =>
  `<stop offset="${offset}" stop-color="${color}" stop-opacity="${opacity}"/>`;
