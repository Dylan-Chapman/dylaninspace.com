/**
 * Draws the trip in from the ground over the 3D view: the first panel's sky,
 * hills and names, drawn as the panel draws them but on the night sky, giving
 * way to the photograph as the trip closes in on it.
 */
import type { Point } from "@/utils/sky/chart";
import { FRAME } from "@/utils/sky/chart-style";
import { drawLines } from "./trip-lines";
import { tripMoment, type SkyData, type TripMoment } from "./trip-moment";
import { drawNames } from "./trip-names";
import { drawStars } from "./trip-stars";
import { tripStyles } from "./trip-styles";
import { pairAt, type Target } from "./trip-targets";
import type { Stage, TripFrame } from "./trip-view";

// The photograph's outline is drawn at least this many CSS pixels across, as
// the panel enlarges it, so it can be found among the stars.
const SMALLEST_FRAME = 10;
// How far the glow above the hills reaches, in the panel's units.
const GLOW = 40;

/** Draws the trip on `canvas`, a canvas over the 3D view's. */
export function tripDrawing(canvas: HTMLCanvasElement, sky: SkyData) {
  const context = canvas.getContext("2d")!;
  const styles = tripStyles(canvas.parentElement!);
  const hills = sky.hills.rows.map((d) => new Path2D(d));
  const ground = new Path2D(sky.hills.ground);
  const { width: wide, horizon } = sky.panel;
  // Where the last drawing put everything the pointer can find.
  let targets: Target[] = [];

  function clear() {
    targets = [];
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
  }

  // The night sky with its glow above the hills, with a hole the photograph
  // always shows through, however small it is.
  function drawBackdrop({ shows, ...moment }: TripMoment) {
    context.globalAlpha = shows.sky;
    context.fillStyle = styles.sky;
    context.fillRect(0, 0, canvas.width, canvas.height);

    moment.onSky();
    const glow = context.createLinearGradient(0, horizon, 0, horizon - GLOW);
    glow.addColorStop(0, styles.glow);
    glow.addColorStop(1, styles.sky);
    context.fillStyle = glow;
    context.fillRect(-wide, horizon - GLOW, 3 * wide, GLOW);

    context.globalCompositeOperation = "destination-out";
    context.globalAlpha = 1;
    moment.photographPath();
    context.fill();
    context.globalCompositeOperation = "source-over";
  }

  // The hills, each row hiding what's behind it, mirrored to either side so
  // they reach across any width of stage.
  function drawHills(moment: TripMoment) {
    moment.onSky();
    context.globalAlpha = moment.shows.sky;
    for (const mirror of [-1, 1, 3]) {
      context.save();
      if (mirror !== 1) {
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
  }

  // The photograph's outline, enlarged around its middle when it's small.
  function drawFrame({ photograph, shows, startScale, ...moment }: TripMoment) {
    const alpha = shows.frame * shows.sky;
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
    moment.onScreen();
    context.globalAlpha = alpha;
    context.strokeStyle = styles.chart[FRAME.color];
    context.lineWidth = Math.max(1, FRAME.width * startScale);
    context.lineJoin = "round";
    context.beginPath();
    photograph.forEach(([x, y], i) =>
      context[i ? "lineTo" : "moveTo"](
        cx + (x - cx) * grow,
        cy + (y - cy) * grow,
      ),
    );
    context.closePath();
    context.stroke();
  }

  /** Draws the trip at `frame`, highlighting the name, star or lines with the key `highlighted`. */
  function draw(frame: TripFrame, stage: Stage, highlighted?: string) {
    const moment = tripMoment(context, styles, sky, frame, stage, highlighted);
    clear();
    drawBackdrop(moment);
    const lines = drawLines(moment);
    const stars = drawStars(moment);
    drawHills(moment);
    drawFrame(moment);
    const names = drawNames(moment);
    context.globalAlpha = 1;
    // In the order they're drawn, so the one on top is found first.
    targets = [...lines, ...stars, ...names];
  }

  return {
    draw,
    clear,
    /** The key of the name, star or lines at `point` on the stage, as last drawn. */
    pairAt: (point: Point) => pairAt(point, targets),
  };
}
