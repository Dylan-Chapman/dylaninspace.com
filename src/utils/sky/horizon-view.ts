/**
 * The sky as it looks from a northern latitude on the evenings a photograph
 * is highest, facing south or north toward it: the horizon, the brightest
 * stars, the patterns people know, and the photograph's place.
 */
import {
  ASCENT,
  boundsOf,
  capitalsBoxOf,
  circleBox,
  figures,
  linesCross,
  namePlacer,
  overlaps,
  pathOf,
  placeStars,
  round,
  type Box,
  type Circle,
  type Label,
  type Point,
} from "@/utils/sky/chart";
import { constellationNames } from "@/utils/sky/constellations";
import {
  altitudeOf,
  directionOf,
  type Direction,
  facingFor,
  lookingToward,
} from "@/utils/sky/horizon";
import { namedStars, patterns, risesHighEnough } from "@/utils/sky/landmarks";

/** The view's width, in the SVG's units; it's as tall as the square panels. */
export const WIDE = 200;
/** How far down the view the horizon is, leaving room for the ground. */
export const HORIZON = 84;
// How far down the view the top of the sky it shows is.
const TOP = 8;
// The faintest stars the view shows, so the patterns stand out from them.
const FAINTEST = 3.2;

/** The font sizes of the names, in the SVG's units. */
export const NAME_SIZE = 4.4;
export const STAR_NAME_SIZE = 3.6;
/** The font size of the close-up area's number. */
export const AREA_NUMBER_SIZE = 3.2;
// How far the number sits from the area's corner, and how much room it
// keeps clear around it, about the width of the paper-colored edge drawn
// around it.
const AREA_NUMBER_GAP = 1.2;
const AREA_NUMBER_ROOM = 0.6;
// A pattern is named only when more than this share of its points are in
// view, so a piece of one at the edge isn't named as though it were whole.
const MOSTLY = 0.5;

const compassPoints = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

export interface HorizonView {
  facing: "south" | "north";
  stars: Circle[];
  /** The lines of every constellation's figure, drawn faintly. */
  others: string;
  /** The lines of the patterns people know. */
  patterns: string;
  /** The lines of the photograph's constellation. */
  figure: string;
  /** The names of the patterns and of the photograph's constellation. */
  names: Label[];
  /** The names of the brightest stars. */
  starNames: Label[];
  /** The close-up area's number, at one of its corners. */
  areaNumber: Label;
  /** The compass points along the horizon. */
  compass: Label[];
  /** The middle of the photograph. */
  target: Point;
}

/** The square area of the view that the close-up shows, by its top-left
 * corner and its size. */
export interface CloseUpArea {
  x: number;
  y: number;
  size: number;
}

const inView = ([x, y]: Point, slack = 0) =>
  x >= -slack && x <= WIDE + slack && y >= -slack && y <= HORIZON;

/**
 * The sky from the ground, facing a point when it's highest from a northern
 * latitude, in the view's units. It shows the sky from the horizon to a
 * little above the point, so a point low in the sky gets a closer view.
 */
export function groundView(center: Point, latitude: number) {
  const highest = center[0];
  const facing = facingFor(center[1], latitude);
  const look = lookingToward(facing);
  const altitude = altitudeOf(directionOf(center, highest, latitude));
  // The top of the view is `top` degrees up, straight ahead, so a point near
  // the zenith gets sky past it, behind the viewer.
  const top = Math.max(40, altitude + 15);
  const scale = (HORIZON - TOP) / (2 * Math.tan(((top / 2) * Math.PI) / 180));

  const placeDirection = (direction: Direction) => {
    const flat = look(direction);
    return (
      flat && ([WIDE / 2 + flat[0] * scale, HORIZON - flat[1] * scale] as Point)
    );
  };
  return {
    facing,
    placeDirection,
    /** Where a point on the sky is in the view, even below the horizon. */
    placeAnywhere: (point: Point) =>
      placeDirection(directionOf(point, highest, latitude)),
    /** Where a point on the sky is in the view, if it's above the horizon. */
    place: (point: Point) => {
      const direction = directionOf(point, highest, latitude);
      return direction[2] < 0 ? undefined : placeDirection(direction);
    },
  };
}

/**
 * The view facing a photograph's middle when it's highest, from a northern
 * latitude, with the area the close-up shows and the figure of
 * `constellation`, given by its abbreviation. The pattern "Finding it"
 * starts from, `landmarkPattern`, is named whenever any of it is in view,
 * so the reader can look for it; other patterns only when most of them is.
 */
export function horizonView(
  center: Point,
  constellation: string,
  latitude: number,
  area: CloseUpArea,
  landmarkPattern?: string,
): HorizonView {
  const { facing, place, placeDirection } = groundView(center, latitude);
  const stars = placeStars((point) => {
    const placed = place(point);
    return placed && inView(placed, 3) ? placed : undefined;
  }, FAINTEST);

  const shown = patterns.filter(
    (pattern) => pattern.constellation !== constellation,
  );
  const figure = figures[constellation] ?? [];
  const size: Point = [WIDE, HORIZON];

  const target = place(center)!;

  // The close-up's number goes above the area's top-left corner, or at the
  // first other corner where it covers no star or pattern's line.
  const numberBox = (label: Label) =>
    capitalsBoxOf(label, AREA_NUMBER_SIZE, AREA_NUMBER_ROOM);
  const above = area.y - AREA_NUMBER_GAP;
  const below =
    area.y + area.size + AREA_NUMBER_GAP + AREA_NUMBER_SIZE * ASCENT;
  const corners: Label[] = [
    { x: area.x, y: above, text: "2", anchor: "start" },
    { x: area.x + area.size, y: above, text: "2", anchor: "end" },
    { x: area.x, y: below, text: "2", anchor: "start" },
    { x: area.x + area.size, y: below, text: "2", anchor: "end" },
  ];
  const drawnLines = [...shown.flatMap(({ lines }) => lines), ...figure].map(
    (line) => line.map(place),
  );
  const isClear = (box: Box) =>
    !linesCross(drawnLines, box) &&
    stars.every((star) => !overlaps(box, circleBox(star)));
  const areaNumber =
    corners.find((label) => isClear(numberBox(label))) ?? corners[0];

  // Names are placed one at a time, each on the first side of its star or
  // pattern where it covers no other name, bright star, the close-up's area
  // or its number.
  const names = namePlacer([WIDE, HORIZON - 4], stars, [
    boundsOf(
      [
        [area.x, area.y],
        [area.x + area.size, area.y + area.size],
      ],
      1,
    ),
    numberBox(areaNumber),
  ]);

  const starNames = namedStars.flatMap(({ name, label = name, point }) => {
    const placed = place(point);
    return placed && inView(placed) && risesHighEnough(point, latitude)
      ? names.beside(placed, label, STAR_NAME_SIZE)
      : [];
  });

  function inViewOf(lines: Point[][]) {
    return lines
      .flat()
      .map(place)
      .filter((point): point is Point => point !== undefined && inView(point));
  }

  /** Places a pattern's name below, above, right or left of it. */
  function nameAround(placed: Point[], text: string) {
    if (placed.length === 0) return [];
    const { left, right, top, bottom } = boundsOf(placed);
    const x = round((left + right) / 2);
    const y = round((top + bottom) / 2 + 1.5);
    return names.place(
      [
        { x, y: round(bottom + 5.5), text, anchor: "middle" },
        { x, y: round(top - 2.5), text, anchor: "middle" },
        { x: round(right + 2), y, text, anchor: "start" },
        { x: round(left - 2), y, text, anchor: "end" },
      ],
      NAME_SIZE,
    );
  }

  function nameOf(lines: Point[][], text: string, whole = 0) {
    const placed = inViewOf(lines);
    return placed.length > whole * lines.flat().length
      ? nameAround(placed, text)
      : [];
  }

  return {
    facing,
    stars,
    others: pathOf(
      Object.entries(figures)
        .filter(([name]) => name !== constellation)
        .flatMap(([, lines]) => lines),
      place,
      size,
    ),
    patterns: pathOf(
      shown.flatMap(({ lines }) => lines),
      place,
      size,
    ),
    figure: pathOf(figure, place, size),
    starNames,
    names: [
      ...nameOf(figure, constellationNames[constellation]),
      ...shown.flatMap(({ lines, name }) =>
        nameOf(lines, name, name === landmarkPattern ? 0 : MOSTLY),
      ),
    ],
    compass: compassPoints.flatMap((text, i) => {
      const placed = placeDirection([
        Math.sin((i * Math.PI) / 4),
        Math.cos((i * Math.PI) / 4),
        0,
      ]);
      return placed && placed[0] > 4 && placed[0] < WIDE - 4
        ? [
            {
              x: round(placed[0]),
              y: HORIZON + 12.5,
              text,
              anchor: "middle" as const,
            },
          ]
        : [];
    }),
    areaNumber,
    target: [round(target[0]), round(target[1])],
  };
}
