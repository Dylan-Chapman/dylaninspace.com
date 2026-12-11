/** Draws the trip's stars as the first panel draws them, fading those over the photograph, and says where its named ones are for the pointer. */
import type { Point } from "@/utils/sky/chart";
import { HIGHLIGHT, STARS } from "@/utils/sky/chart-style";
import { starRadius } from "@/utils/sky/star-radius";
import type { TripMoment } from "./trip-moment";
import type { Target } from "./trip-targets";

// Stars this many magnitudes brighter than the faintest shown fade in, so
// none appears all at once.
const FADING_IN = 0.5;

interface Placed {
  at: Point;
  r: number;
  outline: number;
  appearing: number;
}

export function drawStars(moment: TripMoment): Target[] {
  const { context, sky, styles, shows, stage, startScale, faintest, reach } =
    moment;
  const ratio = context.canvas.width / stage.width;
  const targets: Target[] = [];
  const inside: Placed[] = [];
  const outside: Placed[] = [];
  moment.photographPath();
  for (const [x, y, magnitude, pair] of sky.stars) {
    if (magnitude > faintest) continue;
    const at = moment.onStage(x, y);
    const grow = moment.isHighlighted(pair) ? HIGHLIGHT.starScale : 1;
    const r = starRadius(magnitude, faintest) * startScale * grow;
    const outline = STARS.outline * startScale * grow;
    if (
      at[0] < -r - outline ||
      at[1] < -r - outline ||
      at[0] > stage.width + r + outline ||
      at[1] > stage.height + r + outline
    )
      continue;
    const appearing = Math.min(1, (faintest - magnitude) / FADING_IN + 0.2);
    const list = context.isPointInPath(at[0] * ratio, at[1] * ratio)
      ? inside
      : outside;
    list.push({ at, r, outline, appearing });
    if (pair && reach) targets.push({ pair, star: at, reach: r + reach });
  }
  for (const [list, alpha] of [
    [inside, shows.starsOverPhotograph],
    [outside, 1],
  ] as const) {
    if (alpha <= 0) continue;
    for (const { at, r, outline, appearing } of list) {
      context.globalAlpha = alpha * appearing * shows.sky;
      context.beginPath();
      context.arc(...at, r + outline / 2, 0, 2 * Math.PI);
      context.fillStyle = styles.chart.surface;
      context.fill();
      context.beginPath();
      context.arc(...at, r, 0, 2 * Math.PI);
      context.fillStyle = styles.chart[STARS.color];
      context.fill();
    }
  }
  return targets;
}
