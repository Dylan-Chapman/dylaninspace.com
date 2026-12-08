// Helpers that tests in several folders share. Only tests import them.

/** Lay out SVG path data one stroke to a line, so a snapshot's diff shows which strokes changed. */
export const oneStrokePerLine = (svg: string) => svg.replaceAll("M", "\nM");
