/** Where the side view draws its layers, axis and names, seen from any turn, and the SVG for the parts that move as it turns. */
import { depthScale, EARTH_GAP, markName } from "@/utils/depth-scale";
import { overlaps } from "@/utils/boxes";
import type { DepthLayers } from "@/utils/depth-layers";
import {
  halfHeightOf,
  halfWidthOf,
  placeNames,
  nameBoxAt,
  placesInOrder,
  type NameSide,
  type NameToPlace,
  type PreviousPlace,
} from "@/utils/object-labels";
import { TURNS, turnedView } from "./turned-view";

/** The drawing's size in the SVG's units, with room inside each edge for the axis's names and the objects' names. */
export const AREA = {
  width: 640,
  height: 380,
  padding: { top: 46, right: 70, bottom: 40, left: 24 },
};

interface Outline {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rotation: number;
}

/** What the drawing needs to be drawn from any turn, worked out when the site is built and sent to the page. */
export interface SideDrawingData {
  /** The photograph's size in pixels, which the outlines are counted in. */
  width: number;
  height: number;
  /** How wide the photograph is on the sky, in radians. */
  angle: number;
  kind: "even" | "powers";
  /** The objects the drawing cuts out, the photographed one first, each `at` its share of the way along the axis. */
  objects: { name: string; at: number; outline: Outline }[];
  /** The galaxies behind, drawn as rings around their outlines. */
  behind: { at: number; outline: Outline }[];
  /** The axis's marks, Earth first. */
  marks: { at: number; name: string; named: boolean }[];
}

// The axis that a side view of `layers` lays its distances along.
const sideScale = ({ objects, behind, stars }: DepthLayers) =>
  depthScale(
    [...objects, ...behind].map(({ distance }) => distance),
    stars.map(({ distance }) => distance),
  );

const onAxis = (at: number) => at >= 0 && at <= 1;

/** The stars a side view of `layers` draws, each `at` its share of the way along the axis, the brightest first. */
export function starsOnAxis(layers: DepthLayers) {
  const scale = sideScale(layers);
  return layers.stars
    .map(({ distance, ...star }) => ({ ...star, at: scale.at(distance) }))
    .filter(({ at }) => onAxis(at));
}

/** What a side view of `layers` draws, for a photograph `width` by `height` pixels and `angle` radians wide. */
export function sideDrawingData(
  layers: DepthLayers,
  photograph: { width: number; height: number; angle: number },
): SideDrawingData {
  const scale = sideScale(layers);
  return {
    ...photograph,
    kind: scale.kind,
    objects: layers.objects.map(({ name, distance, outline }) => ({
      name,
      at: scale.at(distance),
      outline,
    })),
    behind: layers.behind
      .map(({ outline, distance }) => ({ outline, at: scale.at(distance) }))
      .filter(({ at }) => onAxis(at)),
    marks: scale.marks.map(({ distance, named }) => ({
      at: scale.at(distance),
      name: markName(distance),
      named,
    })),
  };
}

/** The type's size in the SVG's units: the objects' names and the axis's numbers. */
export interface TypeSizes {
  names: number;
  marks: number;
}

/** The type's size when the drawing is as wide as its units, as it's drawn when the site is built. */
export const USUAL_TYPE: TypeSizes = { names: 12.5, marks: 9 };

// The line from an object to its name.
const NAME_LINE = 10;

/** Where the drawing's names were last drawn and where each goes first, which keep them from moving more than they must as it turns. */
export interface NameMemory {
  /** Where the names were last drawn, each kept there while it has room. */
  was?: (PreviousPlace | undefined)[];
  /** Where each name goes when it has room, from `steadyPlaces`. */
  steady?: (NameSide | undefined)[];
}

/**
 * Where the side view draws everything from `turn` degrees to the side, with
 * the SVG for its lines, the galaxies behind, and its axis and names.
 */
export function sideDrawing(
  data: SideDrawingData,
  turn: number,
  type: TypeSizes = USUAL_TYPE,
  { was = [], steady = [] }: NameMemory = {},
) {
  const { objects } = data;
  const { point, layer, sizeOn } = seenFrom(data, turn);
  const dashed = dashedLines(data, point);
  const places = placeNames(
    namesToPlace(data, point, sizeOn, type).map((name, i) => ({
      ...name,
      was: was[i],
      places: steadyFirst(steady, i),
    })),
    AREA,
  );
  return {
    point,
    /** The SVG transform that draws the photograph, in its pixels, on each object's layer. */
    layers: objects.map(({ at }) => layer(at)),
    edges: edgesMarkup(data, point),
    behind: behindMarkup(data, point, dashed) + dropLines(data, point, dashed),
    front:
      axisMarkup(data, point, type, dashed) + namesMarkup(data, places, type),
    /** Where each object's name went, to pass back as `was` at the next turn. */
    names: places.map(
      (place) => place && { side: place.side, align: place.align },
    ),
  };
}

// The turns the steady places are judged at, and the share of them a name
// needs room at to be drawn at all, so a name that would only flash on for
// a moment as the drawing turns is left out.
const TURN_STEP = 2;
const FEWEST_TURNS = 0.25;

/**
 * The one place for each name, the photographed object's first, that has
 * room at the most turns, off the frame where it can be, so that as the
 * drawing turns the names stay put wherever they can, rather than each taking
 * the best place at each turn. A name with room at too few turns has none.
 */
export function steadyPlaces(
  data: SideDrawingData,
  type: TypeSizes = USUAL_TYPE,
): (NameSide | undefined)[] {
  const turns = Array.from(
    { length: (TURNS.most - TURNS.least) / TURN_STEP + 1 },
    (_, i) => {
      const { point, sizeOn } = seenFrom(data, TURNS.least + i * TURN_STEP);
      return namesToPlace(data, point, sizeOn, type);
    },
  );
  const chosen: (NameSide | undefined)[] = [];
  data.objects.forEach((_, i) => {
    const score = (place: NameSide) => {
      let room = 0;
      let clear = 0;
      for (const names of turns) {
        const name = names[i];
        const placed = placeNames(
          names.slice(0, i + 1).map((other, j) => ({
            ...other,
            places: j === i ? [place] : chosen[j] ? [chosen[j]] : [],
          })),
          AREA,
        );
        if (!placed[i]) continue;
        room += 1;
        const box = nameBoxAt(name, place);
        if (!(name.avoid ?? []).some((mark) => overlaps(box, mark))) clear += 1;
      }
      return { place, room, clear };
    };
    const best = placesInOrder()
      .map(score)
      .reduce((a, b) =>
        b.clear > a.clear || (b.clear === a.clear && b.room > a.room) ? b : a,
      );
    chosen.push(
      best.room >= turns.length * FEWEST_TURNS ? best.place : undefined,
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
    ...placesInOrder().filter(
      ({ side, align }) => side !== place.side || align !== place.align,
    ),
  ];
}

// Where the drawing puts the photograph's pixels from `turn` degrees to the
// side, and how many of its units one pixel spans on a layer.
function seenFrom(data: SideDrawingData, turn: number) {
  const { point, layer } = turnedView({ ...data, area: AREA, turn });
  const sizeOn = (at: number) => {
    const [x0, y0] = point(0, 0, at);
    const [x1, y1] = point(1, 0, at);
    return Math.hypot(x1 - x0, y1 - y0);
  };
  return { point, layer, sizeOn };
}

type Point = (x: number, y: number, at: number) => [number, number];

const round = (value: number) => Math.round(value * 100) / 100;
const escaped = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const line = ([x1, y1]: number[], [x2, y2]: number[], rest = "") =>
  `<line x1="${round(x1)}" y1="${round(y1)}" x2="${round(x2)}" y2="${round(y2)}"${rest}/>`;

type Dashed = (
  from: [number, number, number],
  to: [number, number, number],
  dash: number,
  gap: number,
  rest?: string,
) => string;

// A dashed line between two points, each given as a pixel of the photograph
// on a layer. It always has the same number of dashes, as many as fit when
// it's longest, so as the drawing turns they stretch and shrink with the
// line rather than sliding along it.
function dashedLines(data: SideDrawingData, point: Point): Dashed {
  const ends = [TURNS.least, TURNS.most].map(
    (turn) => turnedView({ ...data, area: AREA, turn }).point,
  );
  return (from, to, dash, gap, rest = "") => {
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
      ` stroke-dasharray="${dash} ${gap}" pathLength="${dashes * (dash + gap) - gap}"${rest}`,
    );
  };
}

// The lines from the corners of the photograph at Earth to its farthest
// layer, and that layer's edge.
function edgesMarkup({ width, height }: SideDrawingData, point: Point) {
  const corners = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ];
  const farEnd = corners
    .map(([x, y]) => point(x, y, 1).map(round).join(","))
    .join(" ");
  return (
    corners.map(([x, y]) => line(point(x, y, 0), point(x, y, 1))).join("") +
    `<polygon points="${farEnd}"/>`
  );
}

// The photographed object's frame, dashed in its color, and a ring around
// each galaxy behind.
function behindMarkup(
  { width, height, objects, behind }: SideDrawingData,
  point: Point,
  dashed: Dashed,
) {
  const { at } = objects[0];
  const corners: [number, number, number][] = [
    [0, 0, at],
    [width, 0, at],
    [width, height, at],
    [0, height, at],
  ];
  const frame = `<g class="stroke-accent" stroke-width="0.75">${corners
    .map((corner, i) => dashed(corner, corners[(i + 1) % 4], 4, 4))
    .join("")}</g>`;
  const rings = behind
    .map(({ outline, at }) => {
      const { x, y, rx, ry, rotation } = ellipseOnLayer(outline, at, point);
      const grown = Math.max(1, SMALLEST_RING / rx);
      return `<ellipse cx="${round(x)}" cy="${round(y)}" rx="${round(rx * grown)}" ry="${round(ry * grown)}" transform="rotate(${round(rotation)} ${round(x)} ${round(y)})"/>`;
    })
    .join("");
  return `${frame}<g class="fill-none stroke-ink-muted" stroke-width="0.6">${rings}</g>`;
}

// The fewest of the drawing's units across a ring's longest side, so the
// smallest galaxies behind still show.
const SMALLEST_RING = 1.5;

/**
 * Where an outline on the photograph falls in the drawing on the layer `at`,
 * as an ellipse: its middle, its half-extents along and across its longest
 * side, and how far that side is turned clockwise, in degrees.
 */
export function ellipseOnLayer(
  { x, y, rx, ry, rotation }: Outline,
  at: number,
  point: Point,
) {
  const turn = (rotation * Math.PI) / 180;
  const [cx, cy] = point(x, y, at);
  const toward = (dx: number, dy: number) => {
    const [px, py] = point(x + dx, y + dy, at);
    return [px - cx, py - cy];
  };
  // The layer is drawn flat, so the outline's axes become two half-extents
  // of the ellipse that aren't square to each other. Turning both by the same
  // amount, `t`, squares them up into its axes.
  const p = toward(rx * Math.cos(turn), rx * Math.sin(turn));
  const q = toward(-ry * Math.sin(turn), ry * Math.cos(turn));
  const t =
    Math.atan2(
      2 * (p[0] * q[0] + p[1] * q[1]),
      p[0] ** 2 + p[1] ** 2 - q[0] ** 2 - q[1] ** 2,
    ) / 2;
  const along = [0, 1].map((i) => p[i] * Math.cos(t) + q[i] * Math.sin(t));
  const across = [0, 1].map((i) => -p[i] * Math.sin(t) + q[i] * Math.cos(t));
  return {
    x: cx,
    y: cy,
    rx: Math.hypot(along[0], along[1]),
    ry: Math.hypot(across[0], across[1]),
    rotation: (Math.atan2(along[1], along[0]) * 180) / Math.PI,
  };
}

// The photographed object's frame as a row of small boxes along each edge,
// for the other objects' names to avoid, since a name across its dashes is
// hard to read. The photographed object's own name may cross it,
// since on a near layer the frame is smaller than the name.
const FRAME_STEP = 4;

function frameLine({ width, height, objects }: SideDrawingData, point: Point) {
  const { at } = objects[0];
  const corners = [
    point(0, 0, at),
    point(width, 0, at),
    point(width, height, at),
    point(0, height, at),
  ];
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

// A line from each object down to the bottom of its layer and along it to
// the axis, where a dot shows its distance.
function dropLines(
  { width, height, objects }: SideDrawingData,
  point: Point,
  dashed: Dashed,
) {
  const drops = objects.map(
    ({ at, outline: { x, y, rx, ry, rotation } }, i) => {
      const bottom = y + halfHeightOf(rx, ry, (rotation * Math.PI) / 180);
      const color =
        i === 0
          ? "stroke-accent fill-accent"
          : "stroke-ink-muted fill-ink-muted";
      const [dotX, dotY] = point(width, height, at);
      return (
        `<g class="${color}">` +
        (bottom < height
          ? dashed([x, bottom, at], [x, height, at], 2, 2)
          : "") +
        dashed([x, height, at], [width, height, at], 2, 2) +
        `<circle cx="${round(dotX)}" cy="${round(dotY)}" r="2" stroke="none"/></g>`
      );
    },
  );
  return `<g stroke-width="0.6">${drops.join("")}</g>`;
}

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

function axisMarkup(
  { width, height, kind, marks }: SideDrawingData,
  point: Point,
  type: TypeSizes,
  dashed: Dashed,
) {
  const axisAt = (at: number) => point(width, height, at);
  const jumpAt = kind === "powers" ? EARTH_GAP : 0;
  const jump = axisAt(jumpAt);
  const end = axisAt(1);
  const placed = marks.map((mark) => ({ ...mark, xy: axisAt(mark.at) }));
  const ticks = placed
    .map(({ xy: [x, y] }) => line([x, y], [x, y + 5]))
    .join("");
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
  const everyMark = numbersOn(marks.map(() => true));
  const gap = type.marks / 2;
  const numbers = fitsSideBySide(everyMark, gap)
    ? everyMark
    : uncrowded(numbersOn(marks.map(({ named }) => named)), gap);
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

// Names go above or below their cut-outs, the photographed object's first.
// Their size is estimated from the number of letters, about half the type's
// size each, since the type isn't measured when the page is built. Names are
// in italic on a wide outline the sky's color, so the lines and stars behind
// them stop short of the letters, and the photographed object's is in its
// frame's color.
function namesToPlace(
  data: SideDrawingData,
  point: Point,
  sizeOn: (at: number) => number,
  type: TypeSizes,
): NameToPlace[] {
  const frame = frameLine(data, point);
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
        width: name.length * type.names * 0.48,
        height: type.names,
        line: NAME_LINE,
        avoid: i === 0 ? [] : frame,
      };
    },
  );
}

function namesMarkup(
  { objects }: SideDrawingData,
  places: ReturnType<typeof placeNames>,
  type: TypeSizes,
) {
  const size = type.names;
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
          ? [x, y - NAME_LINE]
          : side === "below"
            ? [x, y + NAME_LINE]
            : [side === "right" ? x + NAME_LINE : x - NAME_LINE, y];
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
          ` class="stroke-ink-muted" stroke-width="0.75"`,
        ) +
        `<text x="${round(textX)}" y="${round(baseline)}" text-anchor="${anchor}" class="stroke-surface ${color}" stroke-width="${round(size / 2)}" stroke-linejoin="round" paint-order="stroke">${escaped(objects[i].name)}</text></g>`
      );
    })
    .join("");
  return `<g data-names class="font-serif italic" font-size="${round(size)}">${labels}</g>`;
}
