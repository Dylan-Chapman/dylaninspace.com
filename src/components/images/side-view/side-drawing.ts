/** Draws the side view from any turn: the SVG for its lines, the galaxies behind, its axis and names, and where its layers go. */
import { halfHeightOf } from "@/utils/object-labels";
import { axisMarkup } from "./side-axis";
import {
  axisCorner,
  cornersOf,
  seenFrom,
  USUAL_TYPE,
  type SideDrawingData,
  type TypeSizes,
} from "./side-data";
import { dashedLines, line, round, type Dashed } from "./side-markup";
import { namesMarkup, placeSideNames, type NameMemory } from "./side-names";
import { ellipseOnLayer, type Point } from "./turned-view";

/**
 * Where the side view draws everything from `turn` degrees to the side, with
 * the SVG for its lines, the galaxies behind, and its axis and names.
 */
export function sideDrawing(
  data: SideDrawingData,
  turn: number,
  type: TypeSizes = USUAL_TYPE,
  memory: NameMemory = {},
) {
  const view = seenFrom(data, turn);
  const { point, layer } = view;
  const dashed = dashedLines(data, point, type);
  const places = placeSideNames(data, view, type, memory);
  return {
    point,
    /** The SVG transform that draws the photograph, in its pixels, on each object's layer. */
    layers: data.objects.map(({ at }) => layer(at)),
    edges: edgesMarkup(data, point, type),
    behind:
      behindMarkup(data, point, type, dashed) +
      dropLines(data, point, type, dashed),
    front:
      axisMarkup(data, point, type, dashed) + namesMarkup(data, places, type),
    /** Where each object's name went, to pass back as `was` at the next turn. */
    names: places.map(
      (place) => place && { side: place.side, align: place.align },
    ),
  };
}

// The lines from the corners of the photograph at Earth to its farthest
// layer, and that layer's edge.
function edgesMarkup(data: SideDrawingData, point: Point, type: TypeSizes) {
  const corners = cornersOf(data);
  const farEnd = corners
    .map(([x, y]) => point(x, y, 1).map(round).join(","))
    .join(" ");
  return `<g stroke-width="${round(type.line)}">${corners
    .map(([x, y]) => line(point(x, y, 0), point(x, y, 1)))
    .join("")}<polygon points="${farEnd}"/></g>`;
}

// The fewest of the drawing's units across a ring's longest side, so the
// smallest galaxies behind still show.
const SMALLEST_RING = 1.5;

// The photographed object's frame, dashed in its color, and a ring around
// each galaxy behind.
function behindMarkup(
  data: SideDrawingData,
  point: Point,
  type: TypeSizes,
  dashed: Dashed,
) {
  const { at } = data.objects[0];
  const corners = cornersOf(data).map(([x, y]): [number, number, number] => [
    x,
    y,
    at,
  ]);
  const frame = `<g class="stroke-accent" stroke-width="${round(type.line)}">${corners
    .map((corner, i) => dashed(corner, corners[(i + 1) % 4], 5, 5))
    .join("")}</g>`;
  const rings = data.behind
    .map(({ outline, at }) => {
      const { x, y, rx, ry, rotation } = ellipseOnLayer(outline, at, point);
      const grown = Math.max(1, SMALLEST_RING / rx);
      return `<ellipse cx="${round(x)}" cy="${round(y)}" rx="${round(rx * grown)}" ry="${round(ry * grown)}" transform="rotate(${round(rotation)} ${round(x)} ${round(y)})"/>`;
    })
    .join("");
  return `${frame}<g class="fill-none stroke-ink-muted" stroke-width="${round(type.line)}">${rings}</g>`;
}

// The radius of an object's dot on the axis, in widths of the drawing's lines.
const DOT_WIDTHS = 3;

// A line from each object down to the bottom of its layer and along it to
// the axis, where a dot shows its distance.
function dropLines(
  data: SideDrawingData,
  point: Point,
  type: TypeSizes,
  dashed: Dashed,
) {
  const { height, objects } = data;
  const [cornerX, cornerY] = axisCorner(data);
  const drops = objects.map(
    ({ at, outline: { x, y, rx, ry, rotation } }, i) => {
      const bottom = y + halfHeightOf(rx, ry, (rotation * Math.PI) / 180);
      const color =
        i === 0
          ? "stroke-accent fill-accent"
          : "stroke-ink-muted fill-ink-muted";
      const [dotX, dotY] = point(cornerX, cornerY, at);
      return (
        `<g class="${color}">` +
        (bottom < height
          ? dashed([x, bottom, at], [x, height, at], 3, 3)
          : "") +
        dashed([x, height, at], [cornerX, cornerY, at], 3, 3) +
        `<circle cx="${round(dotX)}" cy="${round(dotY)}" r="${round(DOT_WIDTHS * type.line)}" stroke="none"/></g>`
      );
    },
  );
  return `<g stroke-width="${round(type.line)}">${drops.join("")}</g>`;
}
