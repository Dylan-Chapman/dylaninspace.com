/**
 * Draws the trip in from the ground over the 3D view: the first panel's sky,
 * hills and names, drawn as the panel draws them but on the night sky, giving
 * way to the photograph as the trip closes in on it.
 */
import {
  FRAME,
  HIGHLIGHT,
  LINES,
  POINTER_REACH,
  COMPASS_COLOR,
  NAME_OUTLINE,
  STARS,
  colorVariable,
  nameColor,
  type ChartColor,
} from "@/utils/sky/chart-style";
import { starRadius } from "@/utils/sky/star-radius";
import type { Point } from "@/utils/sky/chart";
import type { TripSky } from "@/utils/sky/trip-sky";
import type { finderHills } from "../finder-chart/hills";
import { faintestAt, strengths } from "./trip-fades";
import { pairAt, type Target } from "./trip-targets";
import type { Stage, TripFrame } from "./trip-view";

/** The trip's sky as the browser fetches it, with the first panel's hills. */
export type SkyData = TripSky & { hills: ReturnType<typeof finderHills> };

// The photograph's outline is drawn at least this many CSS pixels across, as
// the panel enlarges it, so it can be found among the stars.
const SMALLEST_FRAME = 10;
// How far the glow above the hills reaches, in the panel's units.
const GLOW = 40;
// Stars this many magnitudes brighter than the faintest shown fade in, so
// none appears all at once.
const FADING_IN = 0.5;
// The largest a pattern's name is drawn, in CSS pixels: chosen by eye, so
// names on a large screen stop growing with the sky well before they loom.
const LARGEST_NAME = 28;

/**
 * The stage's colors and fonts, read from the page's styles. The chart's
 * surface color is the trip's own sky, so outlines cut stars and names out
 * of it.
 */
function stylesOf(element: HTMLElement) {
  const probe = document.createElement("span");
  probe.hidden = true;
  element.append(probe);
  const color = (value: string) => {
    probe.style.color = value;
    return getComputedStyle(probe).color;
  };
  // A canvas can't take every color a browser computes, such as a
  // color-mix, so the hills darken the night color here instead.
  const darkened = (value: string, by: number) => {
    const [r, g, b] = (color(value).match(/[\d.]+/g) ?? []).map(Number);
    return `rgb(${r * by} ${g * by} ${b * by})`;
  };
  const sky = color("var(--color-night-950)");
  const styles = {
    sky,
    glow: color("var(--color-night-800)"),
    hills: [
      color("var(--color-night-900)"),
      darkened("var(--color-night-950)", 0.6),
      darkened("var(--color-night-950)", 0.3),
    ],
    chart: {
      ink: color(colorVariable.ink),
      muted: color(colorVariable.muted),
      rule: color(colorVariable.rule),
      accent: color(colorVariable.accent),
      surface: sky,
    } satisfies Record<ChartColor, string>,
    serif: getComputedStyle(probe).getPropertyValue("--font-serif"),
    mono: getComputedStyle(probe).getPropertyValue("--font-mono"),
  };
  probe.remove();
  return styles;
}

/** Draws the trip on `canvas`, a canvas over the 3D view's. */
export function tripDrawing(canvas: HTMLCanvasElement, sky: SkyData) {
  const context = canvas.getContext("2d")!;
  const styles = stylesOf(canvas.parentElement!);
  const hills = sky.hills.rows.map((d) => new Path2D(d));
  const ground = new Path2D(sky.hills.ground);
  const { width: wide, horizon } = sky.panel;
  const { drawn } = sky;
  // The key of the name highlighted with what it names, and where the last
  // drawing put everything the pointer can find.
  let highlighted: string | undefined;
  let targets: Target[] = [];

  function clear() {
    targets = [];
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
  }

  /** Draws the trip at `frame`, highlighting the name, star or lines with the key `highlight`. */
  function draw(frame: TripFrame, stage: Stage, highlight?: string) {
    highlighted = highlight;
    targets = [];
    const photograph = frame.corners;
    const ratio = canvas.width / stage.width;
    const shows = strengths(frame.zoom, frame.photoSize);
    const startScale = frame.scale / frame.zoom;
    // Nothing is found once the sky has faded into the 3D view.
    const reach = shows.sky > 0 ? POINTER_REACH * startScale : undefined;
    const middle = [stage.width / 2, stage.height / 2];
    const onStage = (x: number, y: number): Point => {
      const [sx, sy] = frame.onStage(x, y);
      return [sx + middle[0], sy + middle[1]];
    };
    const onScreen = () => context.setTransform(ratio, 0, 0, ratio, 0, 0);
    // Draws in the panel's units, turned and zoomed as the trip is.
    const onSky = () => {
      const [ox, oy] = onStage(0, 0);
      const [ax, ay] = onStage(1, 0);
      const [bx, by] = onStage(0, 1);
      context.setTransform(
        ratio * (ax - ox),
        ratio * (ay - oy),
        ratio * (bx - ox),
        ratio * (by - oy),
        ratio * ox,
        ratio * oy,
      );
    };
    const photographPath = () => {
      context.beginPath();
      photograph.forEach(([x, y], i) =>
        context[i ? "lineTo" : "moveTo"](x + middle[0], y + middle[1]),
      );
      context.closePath();
    };

    clear();
    context.globalAlpha = shows.sky;
    context.fillStyle = styles.sky;
    context.fillRect(0, 0, canvas.width, canvas.height);

    onSky();
    const glow = context.createLinearGradient(0, horizon, 0, horizon - GLOW);
    glow.addColorStop(0, styles.glow);
    glow.addColorStop(1, styles.sky);
    context.fillStyle = glow;
    context.fillRect(-wide, horizon - GLOW, 3 * wide, GLOW);

    // The photograph always shows through the sky, however small it is.
    onScreen();
    context.globalCompositeOperation = "destination-out";
    context.globalAlpha = 1;
    photographPath();
    context.fill();
    context.globalCompositeOperation = "source-over";

    onSky();
    const lineWidth = (width: number) => (width * startScale) / frame.scale;
    context.lineCap = "round";
    context.lineJoin = "round";
    const lines = (runs: Point[][], color: string, width: number) => {
      context.globalAlpha = shows.sky;
      context.strokeStyle = color;
      context.lineWidth = lineWidth(width);
      context.beginPath();
      for (const run of runs) {
        run.forEach(([x, y], i) => context[i ? "lineTo" : "moveTo"](x, y));
      }
      context.stroke();
    };
    // Lines and names stop at the photograph's frame, so they never cover it.
    const outsidePhotograph = () => {
      onScreen();
      context.beginPath();
      context.rect(0, 0, stage.width, stage.height);
      photograph.forEach(([x, y], i) =>
        context[i ? "lineTo" : "moveTo"](x + middle[0], y + middle[1]),
      );
      context.closePath();
      context.clip("evenodd");
    };
    context.save();
    outsidePhotograph();
    onSky();
    for (const group of ["others", "patterns", "figure"] as const) {
      for (const { runs, pair } of sky.lines[group]) {
        const { color, width } =
          pair && pair === highlighted
            ? { color: HIGHLIGHT.color, width: HIGHLIGHT.lineWidth }
            : LINES[group];
        lines(runs, styles.chart[color], width);
        if (pair && reach)
          targets.push({
            pair,
            runs: runs.map((run) => run.map(([x, y]) => onStage(x, y))),
            band: reach,
          });
      }
    }
    context.restore();

    onScreen();
    drawStars(frame, stage, startScale, shows, onStage, photographPath, reach);

    // The hills, each row hiding what's behind it, mirrored to either side
    // so they reach across any width of stage.
    onSky();
    context.globalAlpha = shows.sky;
    for (const mirror of [-1, 1, 3]) {
      const flipped = mirror !== 1;
      context.save();
      if (flipped) {
        context.translate(mirror === -1 ? 0 : 2 * wide, 0);
        context.scale(-1, 1);
      }
      hills.forEach((row, i) => {
        context.fillStyle = styles.hills[i] ?? styles.hills.at(-1)!;
        context.fill(row);
      });
      context.fillStyle = styles.hills.at(-1)!;
      context.fill(ground);
      context.restore();
    }
    // Below the panel's bottom edge, on a stage too tall for the sky above.
    context.fillStyle = styles.hills.at(-1)!;
    context.fillRect(-wide, sky.panel.height - 0.1, 3 * wide, 10 * wide);

    onScreen();
    drawFrame(frame, shows.frame * shows.sky, photograph, middle);
    context.save();
    outsidePhotograph();
    drawNames(frame, startScale, shows, onStage, reach);
    context.restore();
    context.globalAlpha = 1;
  }

  function drawStars(
    frame: TripFrame,
    stage: Stage,
    startScale: number,
    shows: ReturnType<typeof strengths>,
    onStage: (x: number, y: number) => Point,
    photographPath: () => void,
    reach: number | undefined,
  ) {
    const faintest = faintestAt(frame.zoom, drawn.faintest);
    const ratio = canvas.width / stage.width;
    const outline = STARS.outline * startScale;
    const inside: [Point, number, number, number][] = [];
    const outside: [Point, number, number, number][] = [];
    photographPath();
    for (const [x, y, magnitude, pair] of sky.stars) {
      if (magnitude > faintest) continue;
      const at = onStage(x, y);
      const grow = pair && pair === highlighted ? HIGHLIGHT.starScale : 1;
      const r = starRadius(magnitude, faintest) * startScale * grow;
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
      list.push([at, r, appearing, grow]);
      if (pair && reach) targets.push({ pair, star: at, reach: r + reach });
    }
    for (const [list, alpha] of [
      [inside, shows.starsOverPhotograph],
      [outside, 1],
    ] as const) {
      if (alpha <= 0) continue;
      for (const [[x, y], r, appearing, grow] of list) {
        context.globalAlpha = alpha * appearing * shows.sky;
        context.beginPath();
        context.arc(x, y, r + (outline * grow) / 2, 0, 2 * Math.PI);
        context.fillStyle = styles.chart.surface;
        context.fill();
        context.beginPath();
        context.arc(x, y, r, 0, 2 * Math.PI);
        context.fillStyle = styles.chart[STARS.color];
        context.fill();
      }
    }
  }

  // The photograph's outline, enlarged around its middle when it's small.
  function drawFrame(
    frame: TripFrame,
    alpha: number,
    photograph: Point[],
    middle: number[],
  ) {
    if (alpha <= 0) return;
    const [cx, cy] = [
      photograph.reduce((sum, [x]) => sum + x, 0) / photograph.length,
      photograph.reduce((sum, [, y]) => sum + y, 0) / photograph.length,
    ];
    const across = Math.hypot(
      photograph[1][0] - photograph[0][0],
      photograph[1][1] - photograph[0][1],
    );
    const grow = Math.max(1, SMALLEST_FRAME / across);
    context.globalAlpha = alpha;
    context.strokeStyle = styles.chart[FRAME.color];
    context.lineWidth = Math.max(1, FRAME.width * (frame.scale / frame.zoom));
    context.beginPath();
    photograph.forEach(([x, y], i) =>
      context[i ? "lineTo" : "moveTo"](
        middle[0] + cx + (x - cx) * grow,
        middle[1] + cy + (y - cy) * grow,
      ),
    );
    context.closePath();
    context.stroke();
  }

  function drawNames(
    frame: TripFrame,
    startScale: number,
    shows: ReturnType<typeof strengths>,
    onStage: (x: number, y: number) => Point,
    reach: number | undefined,
  ) {
    context.lineJoin = "round";
    const textScale = Math.min(startScale, LARGEST_NAME / drawn.nameSize);
    const faintest = faintestAt(frame.zoom, drawn.faintest);
    const beside = ([x, y]: Point, [dx, dy]: Point): Point => [x + dx, y + dy];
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
    for (const name of sky.names) {
      const star = name.kind === "star";
      const size = star ? drawn.starNameSize : drawn.nameSize;
      const alpha = name.late ? shows.lateLandmark : 1;
      // A star's name keeps the same distance from its star as on the
      // first panel, rather than drifting away as the sky grows. A late name
      // has no place on the panel, so it goes just right of its star as the
      // star is drawn now.
      const at: Point = name.late
        ? beside(onStage(name.x, name.y), [
            (starRadius(name.magnitude ?? 0, faintest) + STARS.outline) *
              startScale +
              0.4 * size * textScale,
            0.35 * size * textScale,
          ])
        : name.of
          ? beside(onStage(...name.of), [
              (name.x - name.of[0]) * startScale,
              (name.y - name.of[1]) * startScale,
            ])
          : onStage(name.x, name.y);
      const lit = name.pair !== undefined && name.pair === highlighted;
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
        onStage(point.x, point.y),
        "center",
        `${drawn.compassSize * textScale}px ${styles.mono}`,
        styles.chart[COMPASS_COLOR],
        1,
      );
    }
  }

  return {
    draw,
    clear,
    /** The key of the name, star or lines at `point` on the stage, as last drawn. */
    pairAt: (point: Point) => pairAt(point, targets),
  };
}
