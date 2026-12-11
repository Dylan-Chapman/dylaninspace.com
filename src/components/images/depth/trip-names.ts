/** Writes the trip's names and compass points as the first panel writes them, and says where its names are for the pointer. */
import type { Point } from "@/utils/sky/chart";
import {
  COMPASS_COLOR,
  HIGHLIGHT,
  NAME_OUTLINE,
  STARS,
  nameColor,
} from "@/utils/sky/chart-style";
import { starRadius } from "@/utils/sky/star-radius";
import type { TripMoment } from "./trip-moment";
import type { Target } from "./trip-targets";

const beside = ([x, y]: Point, [dx, dy]: Point): Point => [x + dx, y + dy];

export function drawNames(moment: TripMoment): Target[] {
  const { context, sky, styles, shows, startScale, textScale, reach } = moment;
  const { drawn } = sky;
  const targets: Target[] = [];

  // Writes `text` cut out of the sky, and says where it went.
  const write = (
    text: string,
    [x, y]: Point,
    align: CanvasTextAlign,
    font: string,
    color: string,
    alpha: number,
  ) => {
    if (alpha <= 0) return undefined;
    context.globalAlpha = alpha * shows.sky;
    context.font = font;
    context.textAlign = align;
    context.strokeStyle = styles.chart.surface;
    context.lineWidth = NAME_OUTLINE * textScale;
    context.strokeText(text, x, y);
    context.fillStyle = color;
    context.fillText(text, x, y);
    const measured = context.measureText(text);
    return {
      left: x - measured.actualBoundingBoxLeft,
      right: x + measured.actualBoundingBoxRight,
      top: y - measured.actualBoundingBoxAscent,
      bottom: y + measured.actualBoundingBoxDescent,
    };
  };
  const serif = (size: number, weight = 400) =>
    `italic ${weight} ${size * textScale}px ${styles.serif}`;

  context.save();
  // Names stop at the photograph's frame, so they never cover it.
  moment.outsidePhotograph();
  context.lineJoin = "round";
  for (const name of sky.names) {
    const size = name.kind === "star" ? drawn.starNameSize : drawn.nameSize;
    const alpha = name.late ? shows.lateLandmark : 1;
    // A star's name keeps the same distance from its star as on the first
    // panel, rather than drifting away as the sky grows. A late name has no
    // place on the panel, so it goes just right of its star as the star is
    // drawn now.
    const at: Point = name.late
      ? beside(moment.onStage(name.x, name.y), [
          (starRadius(name.magnitude ?? 0, moment.faintest) + STARS.outline) *
            startScale +
            0.4 * size * textScale,
          0.35 * size * textScale,
        ])
      : name.of
        ? beside(moment.onStage(...name.of), [
            (name.x - name.of[0]) * startScale,
            (name.y - name.of[1]) * startScale,
          ])
        : moment.onStage(name.x, name.y);
    const lit = moment.isHighlighted(name.pair);
    const box = write(
      name.text,
      at,
      name.anchor === "middle" ? "center" : name.anchor,
      serif(size, lit ? HIGHLIGHT.weight : undefined),
      styles.chart[lit ? HIGHLIGHT.color : nameColor(name.kind)],
      alpha,
    );
    if (box && name.pair && reach) targets.push({ pair: name.pair, box });
  }
  for (const point of sky.compass) {
    write(
      point.text,
      moment.onStage(point.x, point.y),
      "center",
      `${drawn.compassSize * textScale}px ${styles.mono}`,
      styles.chart[COMPASS_COLOR],
      1,
    );
  }
  context.restore();
  return targets;
}
