/** Where the side view draws its layers, axis and names, seen from any turn, and the SVG for the parts that move as it turns. */
import { depthScale, EARTH_GAP, markName } from "@/utils/depth-scale";
import type { DepthLayers } from "@/utils/depth-layers";
import {
  halfHeightOf,
  halfWidthOf,
  placeNames,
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
  /** The galaxies behind, drawn as rings. */
  behind: { x: number; y: number; at: number; radius: number }[];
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
      .map(({ x, y, radius, distance }) => ({
        x,
        y,
        radius,
        at: scale.at(distance),
      }))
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

/**
 * Where the side view draws everything from `turn` degrees to the side, with
 * the SVG for its lines, the galaxies behind, and its axis and names. Given
 * where the names were last drawn, as `was`, each keeps its place while it
 * has room.
 */
export function sideDrawing(
  data: SideDrawingData,
  turn: number,
  type: TypeSizes = USUAL_TYPE,
  was: (PreviousPlace | undefined)[] = [],
) {
  const { objects } = data;
  const { point, layer } = turnedView({ ...data, area: AREA, turn });
  // How many of the drawing's units one of the photograph's pixels spans on
  // a layer.
  const sizeOn = (at: number) => {
    const [x0, y0] = point(0, 0, at);
    const [x1, y1] = point(1, 0, at);
    return Math.hypot(x1 - x0, y1 - y0);
  };
  const dashed = dashedLines(data, point);
  const names = namesMarkup(data, point, sizeOn, type, was);
  return {
    point,
    /** The SVG transform that draws the photograph, in its pixels, on each object's layer. */
    layers: objects.map(({ at }) => layer(at)),
    edges: edgesMarkup(data, point),
    behind:
      behindMarkup(data, point, sizeOn, dashed) +
      dropLines(data, point, dashed),
    front: axisMarkup(data, point, type, dashed) + names.markup,
    /** Where each object's name went, to pass back as `was` at the next turn. */
    names: names.places,
  };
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
  sizeOn: (at: number) => number,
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
    .map(({ x, y, at, radius }) => {
      const [cx, cy] = point(x, y, at);
      const r = Math.max(1.5, radius * sizeOn(at));
      return `<circle cx="${round(cx)}" cy="${round(cy)}" r="${round(r)}"/>`;
    })
    .join("");
  return `${frame}<g class="fill-none stroke-ink-muted" stroke-width="0.6">${rings}</g>`;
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
// last one, and moved in to stay inside the drawing. Plex Mono's letters are
// each 0.6 of the type's size wide, so the number's width is known without
// measuring it.
const UNIT = "light-years";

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
  const lastNamed = marks.findLastIndex(({ named }) => named);
  const ticks = placed
    .map(({ xy: [x, y] }) => line([x, y], [x, y + 5]))
    .join("");
  const names = placed
    .map(({ xy: [x, y], name, named }, i) => {
      if (!named) return "";
      const letters = (count: number) => count * 0.6 * type.marks;
      const widest = letters(
        i === lastNamed ? Math.max(name.length, UNIT.length) : name.length,
      );
      const left = round(
        Math.max(
          0,
          Math.min(x - letters(name.length) / 2, AREA.width - widest),
        ),
      );
      const unit =
        i === lastNamed ? `<tspan x="${left}" dy="1.2em">${UNIT}</tspan>` : "";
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
// in italic on an outline the sky's color, so stars behind them don't cut
// into the letters, and the photographed object's is in its frame's color.
function namesMarkup(
  { objects }: SideDrawingData,
  point: Point,
  sizeOn: (at: number) => number,
  type: TypeSizes,
  was: (PreviousPlace | undefined)[],
) {
  const size = type.names;
  const places = placeNames(
    objects.map(({ name, at, outline: { x, y, rx, ry, rotation } }, i) => {
      const [cx, cy] = point(x, y, at);
      const scale = sizeOn(at);
      const turn = (rotation * Math.PI) / 180;
      return {
        x: cx,
        y: cy,
        halfWidth: halfWidthOf(rx, ry, turn) * scale,
        halfHeight: halfHeightOf(rx, ry, turn) * scale,
        width: name.length * size * 0.48,
        height: size,
        line: NAME_LINE,
        was: was[i],
      };
    }),
    AREA,
  );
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
        line(
          [x, y],
          [endX, endY],
          ` class="stroke-ink-muted" stroke-width="0.75"`,
        ) +
        `<text x="${round(textX)}" y="${round(baseline)}" text-anchor="${anchor}" class="stroke-surface ${color}" stroke-width="${round(size / 5)}" paint-order="stroke">${escaped(objects[i].name)}</text>`
      );
    })
    .join("");
  return {
    markup: `<g class="font-serif italic" font-size="${round(size)}">${labels}</g>`,
    places: places.map(
      (place) => place && { side: place.side, align: place.align },
    ),
  };
}
