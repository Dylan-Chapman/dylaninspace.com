// Draw the deckled edges of paper as CSS: an uneven strip for each side.
import { random } from "@/utils/random";

/**
 * How far the paper reaches past the box it is drawn for, in pixels. The
 * uneven line wanders between INSET pixels in from the paper's outer edge
 * and the box itself. The paper leaves its outermost pixel unpainted, because
 * at a fraction of a pixel a mask can't fully hide what is painted there, so
 * the line has to stay inside it.
 */
const DEPTH = 6;
const INSET = 1.3;

/**
 * Each strip is a little larger than DEPTH and empty at both of its narrow
 * ends: OUTSIDE pixels beyond the paper's outer edge, the outermost of them
 * empty, and a pixel past the deepest point of the line. When the paper is
 * rotated or the screen scales by a fraction, the browser blends each end of
 * a repeated strip with the opposite end; with both ends empty, that blending
 * can't draw a faint straight line along the paper.
 */
const OUTSIDE = 2;
const STRIP = OUTSIDE + DEPTH + 1;

/**
 * How much shallower a scrap's edge is than a sheet's: matched by eye, so a
 * scrap the size of a button looks as slightly deckled as a page does.
 */
const SCRAP = 0.5;

/** Distance between the points of the uneven line, in pixels. */
const STEP = 2;

const SIDES = [
  { side: "top", length: 480, seed: 11 },
  { side: "right", length: 440, seed: 23 },
  { side: "bottom", length: 520, seed: 37 },
  { side: "left", length: 400, seed: 53 },
] as const;

/**
 * How far in from the paper's outer edge the paper starts, at every STEP
 * pixels along a side. It is a sum of waves that each fit a whole number of
 * times into the length, so the line meets itself where the strip repeats.
 * The waves are between a third of the length and 4 pixels long, and longer
 * waves are stronger, as in a real deckle: a gentle wander with small bumps
 * along it. Leaving out the longest waves keeps every part of a side about
 * equally deep, so corners meet cleanly.
 */
function profile(length: number, seed: number): number[] {
  const rng = random(seed);
  const waves = Array.from({ length: length / 4 - 2 }, (_, i) => {
    const k = i + 3;
    return {
      k,
      amplitude: rng.range(0.4, 1.2) / k ** 1.1,
      phase: rng.range(0, Math.PI * 2),
    };
  });
  const points = Array.from({ length: length / STEP }, (_, i) => {
    const x = (i * STEP) / length;
    return waves.reduce(
      (sum, w) => sum + w.amplitude * Math.sin(Math.PI * 2 * w.k * x + w.phase),
      0,
    );
  });
  const low = Math.min(...points);
  const high = Math.max(...points);
  return points.map(
    (p) => INSET + ((p - low) / (high - low)) * (DEPTH - INSET),
  );
}

/**
 * One side's strip as an SVG data URL, drawn as if for the top edge and then
 * turned to its side. Depths are in tenths of a pixel and steps along the side
 * are whole units, so the path is short.
 */
function strip(
  side: (typeof SIDES)[number]["side"],
  length: number,
  seed: number,
) {
  const across = STRIP * 10;
  const outer = (OUTSIDE - 1) * 10;
  const line = profile(length, seed).map((d) => Math.round((OUTSIDE + d) * 10));
  line.push(line[0]);
  const moves = line.slice(1).map((d, i) => d - line[i]);
  const top = `M0 ${outer}V${line[0]}l${moves.map((m) => `1 ${m}`).join(" ")}V${outer}z`;
  const along = length / STEP;
  const turn = {
    top: "",
    right: ` transform='matrix(0 1 -1 0 ${across} 0)'`,
    bottom: ` transform='matrix(1 0 0 -1 0 ${across})'`,
    left: ` transform='matrix(0 1 1 0 0 0)'`,
  }[side];
  const [width, height] =
    side === "top" || side === "bottom" ? [along, across] : [across, along];
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${width} ${height}' preserveAspectRatio='none'><path${turn} d='${top.replace(/ -/g, "-")}'/></svg>`;
  // Escape only what a URL inside CSS quotes can't hold as is, to keep it short.
  return `url("data:image/svg+xml,${svg.replace(/[<>#%]/g, encodeURIComponent)}")`;
}

const depths = (scale: number) =>
  `--deckle-depth:${DEPTH * scale}px;--deckle-outside:${OUTSIDE * scale}px;--deckle-strip:${STRIP * scale}px`;

/**
 * The CSS variables that hold each side's strip and its length, and the depths
 * that the paper's mask is measured in, which are smaller on a scrap.
 */
export const deckleCss = () =>
  `:root{${depths(1)};${SIDES.map(
    ({ side, length, seed }) =>
      `--deckle-${side}:${strip(side, length, seed)};--deckle-${side}-length:${length}px`,
  ).join(";")}}.paper-scrap{${depths(SCRAP)}}`;
