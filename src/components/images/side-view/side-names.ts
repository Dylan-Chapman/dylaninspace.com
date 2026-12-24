/** Places the side view's names beside their objects, keeping each in one place as the drawing turns wherever it can, and draws them. */
import { overlaps } from "@/utils/boxes";
import {
  halfHeightOf,
  halfWidthOf,
  nameBoxAt,
  placeNames,
  placesInOrder,
  samePlace,
  type NameSide,
  type NameToPlace,
  type PreviousPlace,
} from "@/utils/object-labels";
import {
  areaOf,
  axisCorner,
  cornersOf,
  seenFrom,
  turnsOf,
  type SideDrawingData,
  type TypeSizes,
} from "./side-data";
import { axisNumbers } from "./side-axis";
import { escaped, line, round } from "./side-markup";
import type { turnedView } from "./turned-view";

type View = ReturnType<typeof turnedView>;

// The line from an object to its name, long enough to see however small the
// drawing is.
const nameLine = ({ line }: TypeSizes) => Math.max(10, 9 * line);

/** Where the drawing's names were last drawn and where each goes first, which keep them from moving more than they must as it turns. */
export interface NameMemory {
  /** Where the names were last drawn, each kept there while it has room. */
  was?: (PreviousPlace | undefined)[];
  /** Where each name goes when it has room, from `steadyPlaces`. */
  steady?: (NameSide | undefined)[];
}

/** Where each object's name goes in the drawing as `view` shows it. */
export function placeSideNames(
  data: SideDrawingData,
  view: View,
  type: TypeSizes,
  { was = [], steady = [] }: NameMemory,
) {
  return placeNames(
    namesToPlace(data, view, type).map((name, i) => ({
      ...name,
      was: was[i],
      places: steadyFirst(steady, i),
    })),
    areaOf(data),
    keptClear(data, view, type),
  );
}

// What no name may cover: the axis's numbers, so a name never hides a
// distance, and the objects it could hide most of, so no name points at
// nothing.
const keptClear = (data: SideDrawingData, view: View, type: TypeSizes) => [
  ...axisNumbers(data, view.point, type).filter(
    (number) => number !== undefined,
  ),
  ...namesToPlace(data, view, type)
    .filter(({ halfHeight }) => halfHeight < type.names)
    .map(({ x, y, halfWidth, halfHeight }) => ({
      left: x - halfWidth,
      right: x + halfWidth,
      top: y - halfHeight,
      bottom: y + halfHeight,
    })),
];

// The turns the steady places are judged at, and the share of them a name
// needs room at, in any place, to be drawn at all, so a name that would only
// flash on for a moment as the drawing turns is left out.
const TURN_STEP = 2;
const FEWEST_TURNS = 0.25;

/**
 * The one place for each name, the photographed object's first, that has
 * room at the most turns, off what it avoids where it can be, so that as the
 * drawing turns the names stay put wherever they can, rather than each taking
 * the best place at each turn. A name with room at too few turns, wherever
 * it goes, has none.
 */
export function steadyPlaces(
  data: SideDrawingData,
  type: TypeSizes,
): (NameSide | undefined)[] {
  const { least, most } = turnsOf(data);
  const turns = Array.from(
    { length: Math.floor((most - least) / TURN_STEP) + 1 },
    (_, i) => {
      const view = seenFrom(data, least + i * TURN_STEP);
      return {
        names: namesToPlace(data, view, type),
        clear: keptClear(data, view, type),
      };
    },
  );
  const chosen: (NameSide | undefined)[] = [];
  data.objects.forEach((_, i) => {
    const score = (place: NameSide) => {
      let room = 0;
      let clear = 0;
      for (const { names, clear: numbers } of turns) {
        const name = names[i];
        const placed = placeNames(
          names.slice(0, i + 1).map((other, j) => ({
            ...other,
            places: j === i ? [place] : chosen[j] ? [chosen[j]] : [],
          })),
          areaOf(data),
          numbers,
        );
        if (!placed[i]) continue;
        room += 1;
        const box = nameBoxAt(name, place);
        if (!(name.avoid ?? []).some((mark) => overlaps(box, mark))) clear += 1;
      }
      return { place, room, clear };
    };
    const roomAnywhere = turns.filter(
      ({ names, clear: numbers }) =>
        placeNames(
          names.slice(0, i + 1).map((other, j) => ({
            ...other,
            places: j === i ? undefined : chosen[j] ? [chosen[j]] : [],
          })),
          areaOf(data),
          numbers,
        )[i],
    ).length;
    const best = placesInOrder()
      .map(score)
      .reduce((a, b) =>
        b.clear > a.clear || (b.clear === a.clear && b.room > a.room) ? b : a,
      );
    chosen.push(
      roomAnywhere >= turns.length * FEWEST_TURNS ? best.place : undefined,
    );
  });
  return chosen;
}

// Where a name may go given the steady places: its own first, then the
// others, or nowhere when it has none. Without steady places, every name goes
// where it fits best.
function steadyFirst(steady: (NameSide | undefined)[], i: number) {
  if (!steady.length) return undefined;
  const place = steady[i];
  if (!place) return [];
  return [
    place,
    ...placesInOrder().filter((other) => !samePlace(other, place)),
  ];
}

// The photographed object's frame as a row of small boxes along each edge,
// for the other objects' names to avoid, since a name across its dashes is
// hard to read. The photographed object's own name may cross it,
// since on a near layer the frame is smaller than the name.
const FRAME_STEP = 4;

function frameLine(data: SideDrawingData, { point }: View) {
  const { at } = data.objects[0];
  const corners = cornersOf(data).map(([x, y]) => point(x, y, at));
  return corners.flatMap(([x1, y1], i) => {
    const [x2, y2] = corners[(i + 1) % 4];
    const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / FRAME_STEP);
    return Array.from({ length: steps + 1 }, (_, step) => {
      const x = x1 + ((x2 - x1) * step) / steps;
      const y = y1 + ((y2 - y1) * step) / steps;
      return { left: x - 1, right: x + 1, top: y - 1, bottom: y + 1 };
    });
  });
}

// The room to the left of an upright drawing's axis, in rows from Earth to its
// far end, for the names to avoid, since a name among the axis's numbers
// reads as one of its marks.
function besideAxis(data: SideDrawingData, { point }: View) {
  if (!areaOf(data).upright) return [];
  const [earthX, earthY] = point(...axisCorner(data), 0);
  const [endX, endY] = point(...axisCorner(data), 1);
  const rows = Math.ceil((earthY - endY) / FRAME_STEP);
  return Array.from({ length: rows }, (_, row) => ({
    left: 0,
    right: earthX + ((endX - earthX) * (row + 0.5)) / rows,
    top: earthY + ((endY - earthY) * (row + 1)) / rows,
    bottom: earthY + ((endY - earthY) * row) / rows,
  }));
}

// Each kind of character's width in the names' italic, as a share of the
// type's size, measured in the browser. Catalog names such as "NGC 1893" are
// mostly capitals and digits, which run wider than lowercase letters.
const WIDE_CAPITALS = "MW";
const NARROW_CAPITALS = "IJ";
const widthOfCharacter = (character: string) => {
  if (character === " ") return 0.23;
  if (WIDE_CAPITALS.includes(character)) return 1;
  if (NARROW_CAPITALS.includes(character)) return 0.38;
  if (/\p{Lu}/u.test(character)) return 0.68;
  if (/\d/.test(character)) return 0.52;
  return 0.47;
};

/**
 * A name's width at a type size, estimated from its characters rather than
 * measured, so placing names needs no browser and can be tested.
 */
export const nameWidth = (name: string, size: number) =>
  [...name].reduce((width, c) => width + widthOfCharacter(c), 0) * size;

// Names go above or below their cut-outs, the photographed object's first.
export function namesToPlace(
  data: SideDrawingData,
  view: View,
  type: TypeSizes,
): NameToPlace[] {
  const { point, sizeOn } = view;
  const frame = frameLine(data, view);
  const axisSide = besideAxis(data, view);
  return data.objects.map(
    ({ name, at, outline: { x, y, rx, ry, rotation } }, i) => {
      const [cx, cy] = point(x, y, at);
      const scale = sizeOn(at);
      const turn = (rotation * Math.PI) / 180;
      return {
        x: cx,
        y: cy,
        halfWidth: halfWidthOf(rx, ry, turn) * scale,
        halfHeight: halfHeightOf(rx, ry, turn) * scale,
        width: nameWidth(name, type.names),
        height: type.names,
        line: nameLine(type),
        avoid: i === 0 ? axisSide : [...axisSide, ...frame],
      };
    },
  );
}

/**
 * The names where they were placed, each with its line. They're in italic
 * on a wide outline the sky's color, so the lines and stars behind them stop
 * short of the letters, and the photographed object's is in its frame's
 * color.
 */
export function namesMarkup(
  { objects }: SideDrawingData,
  places: ReturnType<typeof placeNames>,
  type: TypeSizes,
) {
  const size = type.names;
  const reach = nameLine(type);
  const labels = places
    .map((place, i) => {
      if (!place) return "";
      const { x, y, side, align } = place;
      const anchor =
        side === "right"
          ? "start"
          : side === "left"
            ? "end"
            : align === "middle"
              ? "middle"
              : align;
      const [endX, endY] =
        side === "above"
          ? [x, y - reach]
          : side === "below"
            ? [x, y + reach]
            : [side === "right" ? x + reach : x - reach, y];
      const baseline =
        side === "above"
          ? endY - 4
          : side === "below"
            ? endY + size * 0.75
            : endY + size * 0.3;
      const textX =
        side === "right" ? endX + 3 : side === "left" ? endX - 3 : endX;
      const color = i === 0 ? "fill-accent font-semibold" : "fill-ink";
      return (
        `<g data-name="${i}">` +
        line(
          [x, y],
          [endX, endY],
          ` class="stroke-ink-muted" stroke-width="${round(type.line)}"`,
        ) +
        `<text x="${round(textX)}" y="${round(baseline)}" text-anchor="${anchor}" class="stroke-surface ${color}" stroke-width="${round(size / 2)}" stroke-linejoin="round" paint-order="stroke">${escaped(objects[i].name)}</text></g>`
      );
    })
    .join("");
  return `<g data-names class="font-serif italic" font-size="${round(size)}">${labels}</g>`;
}
