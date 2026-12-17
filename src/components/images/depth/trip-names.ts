/** Writes the trip's names and compass points as the first panel writes them, and says where its names are for the pointer. */
import type { Point } from "@/utils/sky/chart";
import {
  BOLD_NAME_WEIGHT,
  COMPASS_COLOR,
  HIGHLIGHT,
  NAME_OUTLINE,
  STARS,
  nameColor,
} from "@/utils/sky/chart-style";
import { shareInside } from "@/utils/sky/outline";
import { starRadius } from "@/utils/sky/star-radius";
import { clearOfPhotograph } from "./trip-fades";
import { drawnFrame, nameBesideFrame } from "./trip-frame";
import type { TripMoment } from "./trip-moment";
import type { Target } from "./trip-targets";

const beside = ([x, y]: Point, [dx, dy]: Point): Point => [x + dx, y + dy];

export function drawNames(moment: TripMoment): Target[] {
  const { context, sky, styles, shows, startScale, textScale, reach } = moment;
  const { drawn } = sky;
  const targets: Target[] = [];

  // Writes `text` cut out of the sky, and says where it went. A name with no
  // place on the first panel can slide under the photograph as it grows, so
  // it fades `asItGoesUnder` rather than showing cut off.
  const write = (
    text: string,
    [x, y]: Point,
    align: CanvasTextAlign,
    font: string,
    color: string,
    alpha: number,
    scale: number,
    asItGoesUnder = false,
  ) => {
    if (alpha <= 0) return undefined;
    context.font = font;
    context.textAlign = align;
    const measured = context.measureText(text);
    const box = {
      left: x - measured.actualBoundingBoxLeft,
      right: x + measured.actualBoundingBoxRight,
      top: y - measured.actualBoundingBoxAscent,
      bottom: y + measured.actualBoundingBoxDescent,
    };
    const shown = asItGoesUnder
      ? alpha * clearOfPhotograph(shareInside(box, moment.photograph))
      : alpha;
    if (shown <= 0) return undefined;
    context.globalAlpha = shown * shows.sky;
    context.strokeStyle = styles.chart.surface;
    context.lineWidth = NAME_OUTLINE * scale;
    context.strokeText(text, x, y);
    context.fillStyle = color;
    context.fillText(text, x, y);
    return box;
  };
  // An offset on the close-up, turned as far as the trip has turned the sky,
  // so a name stays the same side of its star and the photograph as there.
  const cos = Math.cos(moment.frame.turn);
  const sin = Math.sin(moment.frame.turn);
  const turned = ([dx, dy]: Point, scale: number): Point => [
    scale * (cos * dx - sin * dy),
    scale * (sin * dx + cos * dy),
  ];
  const serif = (pixels: number, weight = 400) =>
    `italic ${weight} ${pixels}px ${styles.serif}`;
  // The photograph's name starts where the panel put it, and moves out as
  // the frame grows so it stays clear of it. It moves around the frame as the
  // sky turns, so it keeps its place among the stars.
  const frame = drawnFrame(moment.photograph);
  const besideFrame = (away: Point, text: string, size: number): Point => {
    context.font = serif(size, BOLD_NAME_WEIGHT);
    const { width } = context.measureText(text);
    // Scaled with the name rather than the sky, since names stop growing on
    // a large stage, and the name's offset includes half its own width.
    return nameBesideFrame(
      frame,
      turned(away, size / drawn.photographNameSize),
      width,
      size,
    );
  };

  context.save();
  // Names stop at the photograph's frame, so they never cover it.
  moment.outsidePhotograph();
  context.lineJoin = "round";
  for (const name of sky.names) {
    // A name from the close-up is written as large as the close-up writes it.
    const scale = name.closeUp ? moment.closeUpTextScale : textScale;
    const size =
      (name.closeUp
        ? drawn.closeUpNameSize
        : name.kind === "star"
          ? drawn.starNameSize
          : name.kind === "photograph"
            ? drawn.photographNameSize
            : drawn.nameSize) * scale;
    const alpha = name.closeUp
      ? shows.closeUpNames
      : name.late
        ? shows.lateLandmark
        : 1;
    // A star's name keeps the same distance from its star as on the first
    // panel, rather than drifting away as the sky grows, and a name from the
    // close-up the same side of its star as there. The landmark's late name
    // has no place on either, so it goes just right of its star as the star
    // is drawn now.
    const at: Point = name.away
      ? besideFrame(name.away, name.text, size)
      : name.offset
        ? beside(moment.onStage(name.x, name.y), turned(name.offset, size))
        : name.late
          ? beside(moment.onStage(name.x, name.y), [
              (starRadius(name.magnitude ?? 0, moment.faintest) +
                STARS.outline) *
                startScale +
                0.4 * size,
              0.35 * size,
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
      name.away || name.anchor === "middle" ? "center" : name.anchor,
      serif(
        size,
        lit
          ? HIGHLIGHT.weight
          : name.kind === "photograph"
            ? BOLD_NAME_WEIGHT
            : undefined,
      ),
      styles.chart[lit ? HIGHLIGHT.color : nameColor(name.kind)],
      alpha,
      scale,
      name.late,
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
      textScale,
    );
  }
  context.restore();
  return targets;
}
