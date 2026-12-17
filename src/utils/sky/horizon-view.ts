/**
 * The sky as it looks from a northern latitude on the evenings a photograph
 * is highest, facing south or north toward it: the horizon, the brightest
 * stars, the patterns people know, and the photograph's place.
 */
import { overlaps, type Box } from "@/utils/boxes";
import {
  ASCENT,
  CUT_OFF,
  besideStar,
  boundsOf,
  boxOf,
  capitalsBoxOf,
  circleBox,
  clipSegment,
  costOfCovering,
  distance,
  figures,
  isCutOff,
  linesCross,
  midpointOfBox,
  namePlacer,
  otherFigures,
  pairKey,
  pairedWith,
  pathOf,
  placeStars,
  round,
  starAt,
  type ChartLines,
  type Label,
  type Point,
  type Star,
} from "@/utils/sky/chart";
import { constellationNames } from "@/utils/sky/constellations";
import {
  altitudeOf,
  directionOf,
  type Direction,
  facingFor,
  lookingToward,
} from "@/utils/sky/horizon";
import {
  namedStars,
  patterns,
  risesHighEnough,
  type Landmark,
  type Pattern,
} from "@/utils/sky/landmarks";

/** The view's width, in the SVG's units; it's as tall as the square panels. */
/**
 * The patterns a chart of a photograph in `constellation` draws as patterns:
 * all but one that is that constellation's own figure, which the chart
 * draws as its figure.
 */
export const patternsBeside = (constellation: string) =>
  patterns.filter((pattern) => pattern.constellation !== constellation);

export const WIDE = 200;
/** How far down the view the horizon is, leaving room for the ground. */
export const HORIZON = 84;
// How far down the view the top of the sky it shows is.
const TOP = 8;
/** The faintest stars the view shows, so the patterns stand out from them. */
export const FAINTEST = 3.2;

/** The font sizes of the names, in the SVG's units. */
export const NAME_SIZE = 4.4;
export const STAR_NAME_SIZE = 3.6;
export const PHOTOGRAPH_NAME_SIZE = 3.6;
export const COMPASS_LETTER_SIZE = 3;
/** The font size of the close-up area's number. */
export const AREA_NUMBER_SIZE = 3.2;
// How far the number sits from the area's corner, and how much room it
// keeps clear around it, about the width of the paper-colored edge drawn
// around it.
const AREA_NUMBER_GAP = 1.2;
const AREA_NUMBER_ROOM = 0.6;
// How much farther from the photograph's frame its name keeps than a star's
// name does from its star, so the name stays clear of the frame on the trip,
// which draws the frame a little larger.
const FRAME_GAP = 1;
// A pattern is named only when more than this share of its points are in
// view, so a piece of one at the edge isn't named as though it were whole.
const MOSTLY = 0.5;

// The sky part of the view, where lines are drawn.
const VIEW: Box = { left: 0, right: WIDE, top: 0, bottom: HORIZON };
// The least a pattern's name keeps from a line or star it's placed beside,
// about the radius of a bright star.
const LINE_GAP = 1.2;
/**
 * How far in from its top and from each side the view fades into the paper,
 * in the SVG's units. Its panel draws the fade, and names keep out of it.
 */
export const FADE_TOP = 15;
export const FADE_SIDE = 30;
// How far down the view keeps a landmark it widens to take in: below the
// faded top, with room above it for a name.
const LANDMARK_TOP = FADE_TOP + NAME_SIZE + 1;

/** How far into the faded edges a box reaches, from 0 outside them to 1. */
function fadedShare({ left, right, top }: Box) {
  return Math.max(
    0,
    (FADE_TOP - top) / FADE_TOP,
    (FADE_SIDE - left) / FADE_SIDE,
    (right - (WIDE - FADE_SIDE)) / FADE_SIDE,
  );
}

const compassPoints = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];

export interface HorizonView {
  facing: "south" | "north";
  /** The stars, each named one paired with its name. */
  stars: Star[];
  /** The lines of every constellation's figure, drawn faintly. */
  others: string;
  /**
   * The lines of the patterns people know: each named pattern's apart,
   * paired with its name, and the rest together.
   */
  patterns: ChartLines[];
  /** The lines of the photograph's constellation, paired with its name. */
  figure: ChartLines;
  /** The names of the patterns and of the photograph's constellation. */
  names: Label[];
  /** The names of the brightest stars. */
  starNames: Label[];
  /** The photograph's name, beside its frame, when there's room for it. */
  photographName?: Label;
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

/** What the view needs from the close-up to mark where it is. */
export interface CloseUpInView {
  /** The area of the view that the close-up shows enlarged. */
  area: CloseUpArea;
  /**
   * The landmark the close-up was drawn for. The view has to take in the
   * same one, since that can widen it, or the area won't line up.
   */
  landmark?: Landmark;
  /** The box around the photograph's frame, as the view draws it. */
  frameBoundsInView?: Box;
}

const inView = ([x, y]: Point, slack = 0) =>
  x >= -slack && x <= WIDE + slack && y >= -slack && y <= HORIZON;

/**
 * The sky from the ground, facing a point when it's highest from a northern
 * latitude, in the view's units. It shows the sky from the horizon to a
 * little above the point, so a point low in the sky gets a closer view, and
 * widens when it has to so that it takes in `landmark` too. `behind` says
 * how far behind the viewer it reaches, as `lookingToward` takes it.
 */
export function groundView(
  center: Point,
  latitude: number,
  landmark?: Point,
  behind?: number,
) {
  const highest = center[0];
  const facing = facingFor(center[1], latitude);
  const look = lookingToward(facing, behind);
  const altitude = altitudeOf(directionOf(center, highest, latitude));
  // The top of the view is `top` degrees up, straight ahead, so a point near
  // the zenith gets sky past it, behind the viewer.
  const top = Math.max(40, altitude + 15);
  const toLandmark = landmark && look(directionOf(landmark, highest, latitude));
  const scale = Math.min(
    (HORIZON - TOP) / (2 * Math.tan(((top / 2) * Math.PI) / 180)),
    // A landmark the view widens to take in stays out of the faded edges.
    ...(toLandmark && toLandmark[1] > 0
      ? [
          (HORIZON - LANDMARK_TOP) / toLandmark[1],
          (WIDE / 2 - FADE_SIDE) / Math.abs(toLandmark[0]),
        ]
      : []),
  );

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
 * What the chart calls a photograph titled `title`, as an atlas names an
 * object: "The Rosette Nebula" is "Rosette Nebula".
 */
export const photographNameOf = (title: string) => title.replace(/^The /, "");

/**
 * The view facing a photograph's middle when it's highest, from a northern
 * latitude, with the figure of `constellation`, given by its abbreviation,
 * and the area `closeUp` shows. It takes in the landmark the close-up was
 * drawn for, as the close-up's own view did, so the area lines up with it.
 * It names the photograph beside its frame from the entry's `title`, before
 * anything else, since the frame is small enough to miss. It always names
 * the landmark's pattern, so the reader knows what to look for, and other
 * patterns only when most of them is in view.
 */
export function horizonView(
  center: Point,
  constellation: string,
  latitude: number,
  { area, landmark, frameBoundsInView }: CloseUpInView,
  title: string,
): HorizonView {
  const { facing, place, placeDirection } = groundView(
    center,
    latitude,
    landmark?.point,
  );
  const stars = placeStars((point) => {
    const placed = place(point);
    return placed && inView(placed, 3) ? placed : undefined;
  }, FAINTEST);

  const shown = patternsBeside(constellation);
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
  const boldLines = [...shown.flatMap(({ lines }) => lines), ...figure];
  const drawnLines = boldLines.map((line) => line.map(place));
  const isClear = (box: Box) =>
    !linesCross(drawnLines, box) &&
    stars.every((star) => !overlaps(box, circleBox(star)));
  const areaNumber =
    corners.find((label) => isClear(numberBox(label))) ?? corners[0];

  const others = otherFigures(constellation);
  const covering = costOfCovering({
    stars,
    bold: drawnLines,
    faint: others.map((line) => line.map(place)),
  });
  const cost = (box: Box) => covering(box) + fadedShare(box);

  // The photograph's name is placed before every other name, since the frame
  // is small enough to miss, so the others keep clear of it. It may cross the
  // close-up's area, which always holds the frame, but not its number.
  const photographName = frameBoundsInView
    ? nameBesideFrame(
        frameBoundsInView,
        photographNameOf(title),
        namePlacer([WIDE, HORIZON - 4], stars, [numberBox(areaNumber)], {
          cost,
        }),
      )
    : undefined;

  // The other names are placed one at a time, each where it covers no other
  // name, bright star, the close-up's area or its number. A name keeps off
  // every star and the bold lines where it can. Next, a pattern's name avoids
  // places where another bold line runs between it and its own lines. Then a
  // name covers as little as it can of the faint lines and the faded edges,
  // where reaching all the way into a fade counts the same as covering one
  // unit of faint line.
  const names = namePlacer(
    [WIDE, HORIZON - 4],
    stars,
    [
      boundsOf(
        [
          [area.x, area.y],
          [area.x + area.size, area.y + area.size],
        ],
        1,
      ),
      numberBox(areaNumber),
      ...(photographName
        ? [boxOf(photographName, PHOTOGRAPH_NAME_SIZE), frameBoundsInView!]
        : []),
    ],
    { cost },
  );

  // The pattern "Finding it" starts from is named next, so only the
  // photograph's name can take its places. When every place around its lines
  // is taken, or none of its lines is drawn in the view, its name goes closer
  // beside one of its stars, where it may cover that star.
  const landmarkPattern = patterns.find(
    ({ name }) => name === landmark?.pattern,
  );
  const landmarkName = landmarkPattern
    ? pairedWith(nameAlways(landmarkPattern), linesKey(landmarkPattern))
    : [];

  const starNames = namedStars.flatMap(
    ({ name, label = name, point, members = [] }) => {
      const placed = place(point);
      return placed && inView(placed) && risesHighEnough(point, latitude)
        ? names.beside(placed, label, STAR_NAME_SIZE, {
            pair: pairKey("star", label),
            members: members.map(place),
          })
        : [];
    },
  );

  const constellationName = constellationNames[constellation];
  // A landmark's pattern that is the photograph's constellation, such as
  // Orion, is named in place of the constellation, and drawn as its figure.
  const figureNamedFor =
    landmarkPattern?.constellation === constellation
      ? landmarkPattern.name
      : constellationName;
  const figureName =
    landmarkPattern?.constellation === constellation
      ? []
      : pairedWith(
          nameOf(figure, constellationName),
          pairKey("lines", constellationName),
        );
  const patternNames = shown
    .filter((pattern) => pattern !== landmarkPattern)
    .flatMap((pattern) =>
      pairedWith(
        nameOf(pattern.lines, pattern.name, MOSTLY),
        linesKey(pattern),
      ),
    );
  const allNames = [...landmarkName, ...figureName, ...patternNames];
  const isNamed = (pair: string) => allNames.some((name) => name.pair === pair);
  const namedPatterns = shown.filter((pattern) => isNamed(linesKey(pattern)));
  const unnamedPatterns = pathOf(
    shown
      .filter((pattern) => !namedPatterns.includes(pattern))
      .flatMap(({ lines }) => lines),
    place,
    size,
  );
  const figureKey = pairKey("lines", figureNamedFor);

  function inViewOf(lines: Point[][]) {
    return lines
      .flat()
      .map(place)
      .filter((point): point is Point => point !== undefined && inView(point));
  }

  /** The pieces of some lines that are drawn in the view. */
  function piecesInView(lines: Point[][]) {
    return lines.flatMap((line) => {
      const placed = line.map(place);
      return placed.flatMap((from, i) => {
        const to = placed[i + 1];
        const piece = from && to && clipSegment(from, to, VIEW);
        return piece ? [piece] : [];
      });
    });
  }

  /**
   * Places a pattern's name as near the middle of its lines in view as it
   * fits: around them, at their middle, or beside one of their stars or
   * pieces.
   */
  function nameAround(lines: Point[][], text: string) {
    const pieces = piecesInView(lines);
    if (pieces.length === 0) return [];
    const { left, right, top, bottom } = boundsOf(pieces.flat());
    const middle = middleOf(pieces);
    const x = round((left + right) / 2);
    const y = round((top + bottom) / 2 + 1.5);
    const besides = [...inViewOf(lines), ...pieces.map(midpointOf)].flatMap(
      (at) => {
        const r = Math.max(starAt(stars, at)?.r ?? 0, LINE_GAP);
        return besideStar({ x: at[0], y: at[1], r }, text);
      },
    );
    const places: Label[] = [
      { x, y: round(bottom + 5.5), text, anchor: "middle" },
      { x, y: round(top - 2.5), text, anchor: "middle" },
      { x: round(right + 2), y, text, anchor: "start" },
      { x: round(left - 2), y, text, anchor: "end" },
      {
        x: round(middle[0]),
        y: round(middle[1] + 1.5),
        text,
        anchor: "middle",
      },
      ...besides,
    ];
    const away = (label: Label) =>
      distance(midpointOfBox(boxOf(label, NAME_SIZE)), middle);
    const otherBold = drawnLines.filter(
      (_, i) => !lines.includes(boldLines[i]),
    );
    return names.place(
      places.sort((a, b) => away(a) - away(b)),
      NAME_SIZE,
      {
        cost: (box) =>
          cost(box) +
          (isCutOff(midpointOfBox(box), pieces, otherBold) ? CUT_OFF : 0),
      },
    );
  }

  function nameOf(lines: Point[][], text: string, whole = 0) {
    const placed = inViewOf(lines);
    return placed.length > whole * lines.flat().length
      ? nameAround(lines, text)
      : [];
  }

  function nameAlways({ lines, name }: Pattern) {
    const placed = inViewOf(lines);
    const around = nameAround(lines, name);
    if (around.length > 0) return around;
    for (const point of placed) {
      const beside = names.beside(point, name, NAME_SIZE);
      if (beside.length > 0) return beside;
    }
    return [];
  }

  return {
    facing,
    stars: names.pairedStars(),
    others: pathOf(others, place, size),
    patterns: [
      ...namedPatterns.map((pattern) => ({
        d: pathOf(pattern.lines, place, size),
        pair: linesKey(pattern),
      })),
      { d: unnamedPatterns },
    ].filter(({ d }) => d),
    figure: {
      d: pathOf(figure, place, size),
      ...(isNamed(figureKey) && { pair: figureKey }),
    },
    starNames,
    names: allNames,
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
    ...(photographName && { photographName }),
    target: [round(target[0]), round(target[1])],
  };
}

/**
 * Places a name beside a frame on any side or corner, as a star's name goes
 * beside its star, clear of the frame itself.
 */
function nameBesideFrame(
  frame: Box,
  text: string,
  placer: ReturnType<typeof namePlacer>,
): Label | undefined {
  const [x, y] = midpointOfBox(frame);
  const r = Math.max(frame.right - frame.left, frame.bottom - frame.top) / 2;
  return placer.place(
    besideStar({ x, y, r: r + FRAME_GAP }, text),
    PHOTOGRAPH_NAME_SIZE,
  )[0];
}

const linesKey = ({ name }: Pattern) => pairKey("lines", name);

const midpointOf = ([[x0, y0], [x1, y1]]: [Point, Point]): Point => [
  (x0 + x1) / 2,
  (y0 + y1) / 2,
];

/** The middle of some pieces of lines, each counted by its length. */
function middleOf(pieces: [Point, Point][]): Point {
  const lengths = pieces.map(([from, to]) => distance(from, to));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const weights = total > 0 ? lengths : lengths.map(() => 1);
  const sum = total > 0 ? total : pieces.length;
  return pieces
    .map(midpointOf)
    .reduce<Point>(
      ([x, y], [mx, my], i) => [
        x + (mx * weights[i]) / sum,
        y + (my * weights[i]) / sum,
      ],
      [0, 0],
    );
}
