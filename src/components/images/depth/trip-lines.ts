/** Draws the trip's constellation lines as the first panel draws them, and says where its named ones are for the pointer. */
import { HIGHLIGHT, LINES } from "@/utils/sky/chart-style";
import type { TripMoment } from "./trip-moment";
import type { Target } from "./trip-targets";

export function drawLines(moment: TripMoment): Target[] {
  const { context, sky, styles, shows, frame, startScale, reach } = moment;
  const targets: Target[] = [];
  context.save();
  // Lines stop at the photograph's frame, so they never cover it.
  moment.outsidePhotograph();
  moment.onSky();
  context.lineCap = "round";
  context.lineJoin = "round";
  context.globalAlpha = shows.sky;
  for (const group of ["others", "patterns", "figure"] as const) {
    for (const { runs, pair } of sky.lines[group]) {
      const { color, width } = moment.isHighlighted(pair)
        ? { color: HIGHLIGHT.color, width: HIGHLIGHT.lineWidth }
        : LINES[group];
      context.strokeStyle = styles.chart[color];
      // Drawn in the panel's units, which grow with the sky, so the line
      // keeps the width it had at the start.
      context.lineWidth = (width * startScale) / frame.scale;
      context.beginPath();
      for (const run of runs) {
        run.forEach(([x, y], i) => context[i ? "lineTo" : "moveTo"](x, y));
      }
      context.stroke();
      if (pair && reach)
        targets.push({
          pair,
          runs: runs.map((run) => run.map(([x, y]) => moment.onStage(x, y))),
          band: reach,
        });
    }
  }
  context.restore();
  return targets;
}
