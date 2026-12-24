/** Draws the side view's axis in light-years, with a number on as many of its marks as have room. */
import { EARTH_GAP } from "@/utils/depth-scale";
import {
  areaOf,
  AXIS_GAP,
  axisCorner,
  LETTER_WIDTH,
  type SideDrawingData,
  type TypeSizes,
} from "./side-data";
import { escaped, line, round, type Dashed } from "./side-markup";
import type { Point } from "./turned-view";

// The axis runs along the layers' lowest corner, so its numbers are clear of
// everything drawn above it, or in an upright drawing, to the right of it. On
// an axis in powers of ten, the stretch from Earth to the first mark is
// dashed, since it isn't to scale. Every mark is numbered when there's room,
// so the reader doesn't have to work out the ones in between. The unit goes
// under the last number, or in an upright drawing above it, where it can run
// past the axis's end instead of needing room beside it.
const UNIT = "light-years";
const LINE_HEIGHT = 1.2;

interface Span {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

// Whether two numbers' boxes are closer than `gap` across, and closer than
// half of it up and down.
const crowds = (a: Span, b: Span, gap: number) =>
  a.left < b.right + gap &&
  b.left < a.right + gap &&
  a.top < b.bottom + gap / 2 &&
  b.top < a.bottom + gap / 2;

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

const axisAt = (data: SideDrawingData, point: Point, at: number) =>
  point(...axisCorner(data), at);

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
  const { width: areaWidth, upright } = areaOf(data);
  const letters = (count: number) => count * LETTER_WIDTH * type.marks;
  const numbersOn = (numbered: boolean[]) => {
    const last = numbered.lastIndexOf(true);
    return placed.map(({ xy: [x, y], name }, i) => {
      if (!numbered[i]) return undefined;
      const widest = letters(
        i === last ? Math.max(name.length, UNIT.length) : name.length,
      );
      const left = Math.max(
        0,
        upright
          ? x - AXIS_GAP - letters(name.length)
          : Math.min(x - letters(name.length) / 2, areaWidth - widest),
      );
      const baseline = upright ? y + 0.35 * type.marks : y + 8 + type.marks;
      const unitLine = i === last ? LINE_HEIGHT * type.marks : 0;
      return {
        left,
        right: left + widest,
        top: baseline - type.marks - (upright ? unitLine : 0),
        bottom: baseline + (upright ? 0 : unitLine),
        baseline,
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
  const { kind, marks } = data;
  const { upright } = areaOf(data);
  const corner = axisCorner(data);
  const jumpAt = kind === "powers" ? EARTH_GAP : 0;
  const jump = axisAt(data, point, jumpAt);
  const end = axisAt(data, point, 1);
  const placed = marks.map((mark) => ({
    ...mark,
    xy: axisAt(data, point, mark.at),
  }));
  const ticks = placed
    .map(({ xy: [x, y] }) =>
      line([x, y], upright ? [x - AXIS_GAP / 2, y] : [x, y + 5]),
    )
    .join("");
  const numbers = axisNumbers(data, point, type);
  const names = placed
    .map(({ name }, i) => {
      const number = numbers[i];
      if (!number) return "";
      const x = round(number.left);
      const text = (words: string, y: number) =>
        `<text x="${x}" y="${round(y)}">${escaped(words)}</text>`;
      const unitLine = LINE_HEIGHT * type.marks * (upright ? -1 : 1);
      return (
        text(name, number.baseline) +
        (number.last ? text(UNIT, number.baseline + unitLine) : "")
      );
    })
    .join("");
  return (
    `<g class="stroke-ink-muted" stroke-width="${round(type.line * 1.5)}">` +
    (jumpAt ? dashed([...corner, 0], [...corner, jumpAt], 3, 4) : "") +
    line(jump, end) +
    ticks +
    `</g><g class="fill-ink-muted stroke-surface font-mono" stroke-width="${round(type.marks / 2)}" stroke-linejoin="round" paint-order="stroke" font-size="${round(type.marks)}">${names}</g>`
  );
}
