/** What the side view draws, worked out when the site is built and sent to the page: its objects and galaxies behind along the axis, and the axis's marks. */
import { depthScale, markName } from "@/utils/depth-scale";
import type { DepthLayers } from "@/utils/depth-layers";
import { turnedView, turnsIn, type Outline } from "./turned-view";

/** The drawing's size in the SVG's units, with room inside each edge for the axis's names and the objects' names. */
export interface DrawingArea {
  width: number;
  height: number;
  padding: { top: number; right: number; bottom: number; left: number };
  /** Whether the axis climbs the area, for a screen held upright, rather than running across it. */
  upright?: boolean;
}

export const AREA: DrawingArea = {
  width: 640,
  height: 380,
  padding: { top: 50, right: 43, bottom: 40, left: 26 },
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
  /** The area the page draws it in, when it isn't the usual one. */
  area?: DrawingArea;
}

/** The area `data` is drawn in. */
export const areaOf = (data: SideDrawingData) => data.area ?? AREA;

/** How far the reader can turn a drawing of `data`, in degrees. */
export const turnsOf = (data: SideDrawingData) => turnsIn(areaOf(data));

/** The corner of the photograph, in its pixels, that the axis runs along on every layer: the lowest, on the side its numbers have room. */
export const axisCorner = (data: SideDrawingData): [number, number] => [
  areaOf(data).upright ? 0 : data.width,
  data.height,
];

/**
 * The area for a drawing of `data` with room for `height` units: as tall as
 * the drawing needs, up to that room, and never shorter than the usual area.
 * Under the axis it keeps room for two lines of its numbers in `type`,
 * down to the second line's descenders. The room around the other edges, for
 * the names, shrinks with the names' type, so a large screen, which draws
 * them smaller than the drawing's units, leaves less of it empty.
 */
export function areaWithin(
  data: SideDrawingData,
  height: number,
  type: TypeSizes,
) {
  const names = Math.min(1, type.names / USUAL_TYPE.names);
  const padding = {
    top: Math.round(AREA.padding.top * names),
    right: Math.round(AREA.padding.right * names),
    bottom: Math.ceil(10 + 2.5 * type.marks),
    left: Math.round(AREA.padding.left * names),
  };
  const room = {
    ...AREA,
    padding,
    height: Math.max(AREA.height, Math.floor(height)),
  };
  const { heightUsed } = turnedView({ ...data, area: room });
  return {
    ...room,
    height: Math.min(room.height, Math.max(AREA.height, Math.ceil(heightUsed))),
  };
}

/** Sizes in the SVG's units: the type of the objects' names and of the axis's numbers, and how thick the lines are. */
export interface TypeSizes {
  names: number;
  marks: number;
  line: number;
}

/**
 * The upright area, `height` units tall, with room for the widest of `marks`'
 * numbers to its left in `type`, and for a name above the farthest object.
 */
export function uprightArea(
  { marks }: Pick<SideDrawingData, "marks">,
  height: number,
  type: TypeSizes,
): DrawingArea {
  const widest = Math.max(...marks.map(({ name }) => name.length));
  return {
    width: AREA.width,
    height: Math.floor(height),
    padding: {
      top: Math.ceil(1.5 * type.names),
      right: 8,
      bottom: Math.ceil(type.marks),
      left: Math.ceil(widest * LETTER_WIDTH * type.marks + AXIS_GAP),
    },
    upright: true,
  };
}

/** How wide each letter of the axis's numbers is, as a share of the type's size, which is the same for all of them in Plex Mono, so a number's width is known without measuring it. */
export const LETTER_WIDTH = 0.6;

/** How far the axis's numbers are from it. */
export const AXIS_GAP = 14;

/** The type's size when the drawing is as wide as its units, which the page scales from to fit the screen. */
export const USUAL_TYPE: TypeSizes = {
  names: 13.5,
  marks: 10,
  line: 0.75,
};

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
  turnedView({ ...data, area: areaOf(data), turn });

/** The photograph's corners, in its pixels, clockwise from the top left. */
export const cornersOf = ({ width, height }: SideDrawingData) => [
  [0, 0],
  [width, 0],
  [width, height],
  [0, height],
];
