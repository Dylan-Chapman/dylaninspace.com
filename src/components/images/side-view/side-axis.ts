/** Draws the side view's axis in light-years, with a number on as many of its marks as have room. */
import { EARTH_GAP } from "@/utils/depth-scale";
import {
  areaOf,
  AXIS_GAP,
  axisCorner,
  type SideDrawingData,
  type TypeSizes,
} from "./side-data";
import { escaped, line, round, type Dashed } from "./side-markup";
import type { Point } from "./turned-view";

// The axis runs along the layers' lowest corner, so its numbers are clear of
// everything drawn above it, or in an upright drawing, to the right of it. On
// an axis in powers of ten, the stretch from Earth to the first mark is
// dashed, since it isn't to scale. Every mark is numbered when there's room,
// so the reader doesn't have to work out the ones in between. Plex Mono's
// letters are each 0.6 of the type's size wide, so a number's width is known
// without measuring it.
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
        upright
          ? x - AXIS_GAP - widest
          : Math.min(x - letters(name.length) / 2, areaWidth - widest),
      );
      const top = upright ? y - type.marks / 2 : y + 8;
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
      // An upright drawing's numbers end beside the axis.
      const x = round(upright ? number.right : number.left);
      const anchor = upright ? ` text-anchor="end"` : "";
      const unit = number.last
        ? `<tspan x="${x}" dy="1.2em">${UNIT}</tspan>`
        : "";
      return `<text x="${x}" y="${round(number.top + type.marks * (upright ? 0.85 : 1))}"${anchor}>${escaped(name)}${unit}</text>`;
    })
    .join("");
  return (
    `<g class="stroke-ink-muted" stroke-width="${round(type.line * 1.5)}">` +
    (jumpAt ? dashed([...corner, 0], [...corner, jumpAt], 3, 4) : "") +
    line(jump, end) +
    ticks +
    `</g><g class="fill-ink-muted font-mono" font-size="${round(type.marks)}">${names}</g>`
  );
}
