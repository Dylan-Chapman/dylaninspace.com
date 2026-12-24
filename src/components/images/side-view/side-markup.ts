/** The SVG the side view's parts are drawn with: rounded numbers, escaped text, and lines, plain or dashed. */
import {
  seenFrom,
  turnsOf,
  USUAL_TYPE,
  type SideDrawingData,
  type TypeSizes,
} from "./side-data";
import type { Point } from "./turned-view";

export const round = (value: number) => Math.round(value * 100) / 100;

export const escaped = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const line = ([x1, y1]: number[], [x2, y2]: number[], rest = "") =>
  `<line x1="${round(x1)}" y1="${round(y1)}" x2="${round(x2)}" y2="${round(y2)}"${rest}/>`;

/** A dashed line between two pixels of the photograph, each on a layer, its dashes and gaps counted in widths of the line. */
export type Dashed = (
  from: [number, number, number],
  to: [number, number, number],
  dash: number,
  gap: number,
  rest?: string,
) => string;

/**
 * Draws dashed lines as `point` places them. Each always has the same number
 * of dashes, as many as fit when it's longest, so as the drawing turns they
 * stretch and shrink with the line rather than sliding along it.
 */
export function dashedLines(
  data: SideDrawingData,
  point: Point,
  { line: thickness }: TypeSizes = USUAL_TYPE,
): Dashed {
  const { least, most } = turnsOf(data);
  const ends = [least, most].map((turn) => seenFrom(data, turn).point);
  return (from, to, dashWidths, gapWidths, rest = "") => {
    const dash = round(dashWidths * thickness);
    const gap = round(gapWidths * thickness);
    const longest = Math.max(
      ...ends.map((seen) => {
        const [x1, y1] = seen(...from);
        const [x2, y2] = seen(...to);
        return Math.hypot(x2 - x1, y2 - y1);
      }),
    );
    const dashes = Math.max(Math.round((longest + gap) / (dash + gap)), 1);
    return line(
      point(...from),
      point(...to),
      ` stroke-dasharray="${dash} ${gap}" pathLength="${round(dashes * (dash + gap) - gap)}"${rest}`,
    );
  };
}
