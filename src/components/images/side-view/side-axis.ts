/** Draws the side view's axis in light-years, with a number on as many of its marks as have room. */
import { EARTH_GAP } from "@/utils/depth-scale";
import { AREA, type SideDrawingData, type TypeSizes } from "./side-data";
import { escaped, line, round, type Dashed } from "./side-markup";
import type { Point } from "./turned-view";

// The axis runs along the layers' lowest corner, so its names are clear of
// everything drawn above it. On an axis in powers of ten, the stretch from
// Earth to the first mark is dashed, since it isn't to scale. Each mark's
// number is centered on its tick, with "light-years" on a line under the
// last one, and moved in to stay inside the drawing. Every mark is numbered
// when no two numbers crowd each other, as on a wide screen, so the reader
// doesn't have to work out the ones in between; otherwise only the scale's
// named marks are, leaving out any that still crowd. Plex Mono's letters are
// each 0.6 of the type's size wide, so the number's width is known without
// measuring it.
const UNIT = "light-years";

interface Span {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

// Whether two numbers' boxes are closer than `gap` across and overlap up and
// down.
const crowds = (a: Span, b: Span, gap: number) =>
  a.left < b.right + gap &&
  b.left < a.right + gap &&
  a.top < b.bottom &&
  b.top < a.bottom;

const fitsSideBySide = (spans: (Span | undefined)[], gap: number) => {
  const shown = spans.filter((span) => span !== undefined);
  return shown.every((span, i) => i === 0 || !crowds(shown[i - 1], span, gap));
};

// Leaves out each number that crowds the one before it, keeping the first and
// the last, which leaves out the one before it instead.
function uncrowded<T extends Span>(spans: (T | undefined)[], gap: number) {
  const last = spans.findLastIndex((span) => span !== undefined);
  const kept: number[] = [];
  spans.forEach((span, i) => {
    if (!span) return;
    const before = kept.at(-1);
    if (before === undefined || !crowds(spans[before]!, span, gap))
      kept.push(i);
    else if (i === last && kept.length > 1) kept[kept.length - 1] = i;
  });
  return spans.map((span, i) => (kept.includes(i) ? span : undefined));
}

const axisAt = ({ width, height }: SideDrawingData, point: Point, at: number) =>
  point(width, height, at);

/**
 * Where the axis's numbers go as `point` places it, in type `type.marks`
 * units tall: one box for each mark that has a number, and undefined for
 * each that doesn't.
 */
export function axisNumbers(
  data: SideDrawingData,
  point: Point,
  type: TypeSizes,
) {
  const placed = data.marks.map((mark) => ({
    ...mark,
    xy: axisAt(data, point, mark.at),
  }));
  const letters = (count: number) => count * 0.6 * type.marks;
  const numbersOn = (numbered: boolean[]) => {
    const last = numbered.lastIndexOf(true);
    return placed.map(({ xy: [x, y], name }, i) => {
      if (!numbered[i]) return undefined;
      const widest = letters(
        i === last ? Math.max(name.length, UNIT.length) : name.length,
      );
      const left = Math.max(
        0,
        Math.min(x - letters(name.length) / 2, AREA.width - widest),
      );
      const top = y + 8;
      const lines = i === last ? 2.2 : 1;
      return {
        left,
        right: left + widest,
        top,
        bottom: top + lines * type.marks,
        last: i === last,
      };
    });
  };
  const everyMark = numbersOn(placed.map(() => true));
  const gap = type.marks / 2;
  return fitsSideBySide(everyMark, gap)
    ? everyMark
    : uncrowded(numbersOn(placed.map(({ named }) => named)), gap);
}

/** The axis as `point` places it, its numbers in type `type.marks` units tall. */
export function axisMarkup(
  data: SideDrawingData,
  point: Point,
  type: TypeSizes,
  dashed: Dashed,
) {
  const { width, height, kind, marks } = data;
  const jumpAt = kind === "powers" ? EARTH_GAP : 0;
  const jump = axisAt(data, point, jumpAt);
  const end = axisAt(data, point, 1);
  const placed = marks.map((mark) => ({
    ...mark,
    xy: axisAt(data, point, mark.at),
  }));
  const ticks = placed
    .map(({ xy: [x, y] }) => line([x, y], [x, y + 5]))
    .join("");
  const numbers = axisNumbers(data, point, type);
  const names = placed
    .map(({ xy: [, y], name }, i) => {
      const number = numbers[i];
      if (!number) return "";
      const left = round(number.left);
      const unit = number.last
        ? `<tspan x="${left}" dy="1.2em">${UNIT}</tspan>`
        : "";
      return `<text x="${left}" y="${round(y + 8 + type.marks)}">${escaped(name)}${unit}</text>`;
    })
    .join("");
  return (
    `<g class="stroke-ink-muted" stroke-width="0.75">` +
    (jumpAt ? dashed([width, height, 0], [width, height, jumpAt], 2, 3) : "") +
    line(jump, end) +
    ticks +
    `</g><g class="fill-ink-muted font-mono" font-size="${round(type.marks)}">${names}</g>`
  );
}
