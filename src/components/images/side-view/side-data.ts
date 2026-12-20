/** What the side view draws, worked out when the site is built and sent to the page: its objects and galaxies behind along the axis, and the axis's marks. */
import { depthScale, markName } from "@/utils/depth-scale";
import type { DepthLayers } from "@/utils/depth-layers";
import { turnedView, type Outline } from "./turned-view";

/** The drawing's size in the SVG's units, with room inside each edge for the axis's names and the objects' names. */
export const AREA = {
  width: 640,
  height: 380,
  padding: { top: 46, right: 70, bottom: 40, left: 24 },
};

/** What the drawing needs to be drawn from any turn. */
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

/** The type's size in the SVG's units: the objects' names and the axis's numbers. */
export interface TypeSizes {
  names: number;
  marks: number;
}

/** The type's size when the drawing is as wide as its units, as it's drawn when the site is built. */
export const USUAL_TYPE: TypeSizes = { names: 12.5, marks: 9 };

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

/** Where the drawing puts the photograph's pixels from `turn` degrees to the side. */
export const seenFrom = (data: SideDrawingData, turn: number) =>
  turnedView({ ...data, area: AREA, turn });

/** The photograph's corners, in its pixels, clockwise from the top left. */
export const cornersOf = ({ width, height }: SideDrawingData) => [
  [0, 0],
  [width, 0],
  [width, height],
  [0, height],
];
