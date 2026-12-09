/**
 * The close-up of a finder chart: a small square area of the horizon view
 * around a photograph, enlarged, with the photograph in its frame. It's
 * drawn from the horizon view, so it's the same way up as the sky looks when
 * the photograph is highest: north up and east to the left facing south, and
 * the other way round facing north.
 */
import {
  PANEL,
  brightStars,
  figures,
  outlinePath,
  pathOf,
  besideStar,
  boxOf,
  circleBox,
  isInside,
  linesCross,
  namePlacer,
  separation,
  overlaps,
  round,
  starAt,
  starNames,
  starRadius,
  stepToward,
  type Box,
  type Label,
  type Circle,
  type Point,
} from "@/utils/sky/chart";
import { groundView, type CloseUpArea } from "@/utils/sky/horizon-view";
import { risesHighEnough, type Landmark } from "@/utils/sky/landmarks";
import { pixelToSky, type PlateSolve } from "@/utils/stars";

/**
 * The ground view around a photograph's middle, and how many of its units a
 * degree is there.
 */
function groundAround(
  solve: PlateSolve,
  width: number,
  height: number,
  latitude: number,
) {
  const center = pixelToSky(solve, width / 2, height / 2);
  const ground = groundView(center, latitude);
  const middle = ground.placeAnywhere(center)!;
  const north = ground.placeAnywhere([center[0], center[1] + 1])!;
  return {
    center,
    middle,
    place: (point: Point) => ground.placeAnywhere(point),
    perDegree: Math.hypot(north[0] - middle[0], north[1] - middle[1]),
  };
}

/** The outline of a photograph on the sky, with points along each side. */
function frameOutline(solve: PlateSolve, width: number, height: number) {
  const steps = 8;
  const corners: Point[] = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ];
  const outline: Point[] = [];
  corners.forEach(([x0, y0], i) => {
    const [x1, y1] = corners[(i + 1) % 4];
    for (let step = 0; step < steps; step++)
      outline.push(
        pixelToSky(
          solve,
          x0 + ((x1 - x0) * step) / steps,
          y0 + ((y1 - y0) * step) / steps,
        ),
      );
  });
  return outline;
}

const inPanel = (x: number, y: number, slack = 0) =>
  x >= -slack && x <= PANEL + slack && y >= -slack && y <= PANEL + slack;

/**
 * The faintest stars a panel shows, by how much sky it spans, so a wide
 * panel isn't crowded with stars. Tuned by eye: every star in the catalog,
 * down to magnitude 6.5, for 10° of sky, 5.8 for 30° and 5.3 for 60°.
 */
export const faintestFor = (span: number) =>
  Math.min(6.5, 8 - 1.5 * Math.log10(span));

// How much bigger a star is drawn in the close-up for each magnitude
// brighter, less than in the horizon view, since the close-up is drawn
// larger on the page and shows more stars. Matched by eye to the Pleiades
// at 18°.
const STAR_STEP = 0.2;

/** The font size of star names in the close-up, in the SVG's units. */
export const CLOSE_UP_NAME_SIZE = 4.4;

// The close-up is this many times as wide as the photograph's longer side,
// and never less than MIN_SPAN degrees, a little more than binoculars show.
const ZOOM = 4;
const MIN_SPAN = 8;

// The close-up stretches to take in the landmark that "Finding it" starts
// from, as long as it then spans no more than REACH degrees, keeping ROOM
// degrees clear around the landmark and the photograph for their names.
const REACH = 20;
const ROOM = 1.5;
// How far a pointer to a landmark beyond the close-up sits from its edge,
// in the SVG's units.
const POINTER_INSET = 4;

/**
 * The square the compass takes up in a corner of the panel, in the SVG's
 * units.
 */
export const COMPASS_SIZE = 18;

// A frame narrower than this, in the SVG's units, gets a ring around it.
const SMALLEST_FRAME = 3;
// The horizon view draws the frame at least this wide, in its units, so a
// small photograph still shows as a speck.
const SMALLEST_FRAME_IN_VIEW = 1.5;

export interface CloseUp {
  /** How much sky the panel spans across, in degrees. */
  span: number;
  /** The area of the horizon view that the panel shows enlarged. */
  area: CloseUpArea;
  stars: Circle[];
  /** The lines of the constellation's figure. */
  figure: string;
  /** The lines of the other constellations' figures. */
  others: string;
  /** The photograph's frame. */
  frame: string;
  /**
   * An SVG transform that lays the photograph, at its size in pixels, over
   * its frame. It's exact at the photograph's middle and close enough
   * elsewhere for any field the panel shows.
   */
  photo: string;
  /**
   * How big the photograph's frame is drawn, across or down, whichever is
   * more, in the SVG's units.
   */
  photoSize: number;
  /** The top-left corner of the compass's square, in a corner of the panel. */
  compass: Point;
  /** A ring around the frame when it's too small to see at this scale. */
  ring?: Circle;
  /** The photograph's frame in the horizon view, at least big enough to see. */
  frameInView: string;
  /**
   * The names of the brighter stars in the panel that have them, after the
   * landmark's: beside it when it's in the panel, or at the panel's edge
   * with an arrow pointing toward it when it's beyond.
   */
  names: Label[];
}

/**
 * How big the close-up is and where its middle is, in the horizon view's
 * units: `usual` across around the photograph's middle, or, to take in a
 * landmark near enough, as near the middle as it can be while reaching it.
 * A wide photograph's usual close-up can already take in a landmark farther
 * than `REACH`.
 */
function reachFor(
  outline: Point[],
  target: Point,
  usual: number,
  perDegree: number,
  landmark: Point | undefined,
): { size: number; middle: Point; reaches: boolean } {
  const centered = { size: usual, middle: target, reaches: false };
  if (!landmark) return centered;
  const room = ROOM * perDegree;
  const xs = [...outline.map(([x]) => x), landmark[0]];
  const ys = [...outline.map(([, y]) => y), landmark[1]];
  const [left, right] = [Math.min(...xs) - room, Math.max(...xs) + room];
  const [top, bottom] = [Math.min(...ys) - room, Math.max(...ys) + room];
  const size = Math.max(usual, right - left, bottom - top);
  if (size > Math.max(usual, REACH * perDegree)) return centered;
  return {
    size,
    middle: [
      clamp(target[0], right - size / 2, left + size / 2),
      clamp(target[1], bottom - size / 2, top + size / 2),
    ],
    reaches: true,
  };
}

// The corners of the panel, bottom right first, where a compass usually
// goes.
const PANEL_CORNERS: Point[] = [
  [1, 1],
  [0, 1],
  [1, 0],
  [0, 0],
];

/**
 * The square for the compass: in the first corner of the panel that's clear
 * of every box in `avoid` and covers as little as `cost` counts, or bottom
 * right when none is clear.
 */
function compassCorner(avoid: Box[], cost: (box: Box) => number): Box {
  const squares = PANEL_CORNERS.map(([right, bottom]) => ({
    left: right * (PANEL - COMPASS_SIZE),
    right: right * (PANEL - COMPASS_SIZE) + COMPASS_SIZE,
    top: bottom * (PANEL - COMPASS_SIZE),
    bottom: bottom * (PANEL - COMPASS_SIZE) + COMPASS_SIZE,
  }));
  return (
    squares
      .filter((square) => avoid.every((box) => !overlaps(square, box)))
      .reduce<Box | undefined>(
        (best, square) => (best && cost(best) <= cost(square) ? best : square),
        undefined,
      ) ?? squares[0]
  );
}

/**
 * Places for a name just inside the panel's edge where a line from `from`
 * toward `toward` leaves it, with an arrow pointing that way: there first,
 * then further and further along the edge either side.
 */
function pointerTo(from: Point, toward: Point, text: string): Label[] {
  const [dx, dy] = [toward[0] - from[0], toward[1] - from[1]];
  const reach = (start: number, step: number) =>
    step === 0
      ? Infinity
      : ((step > 0 ? PANEL - POINTER_INSET : POINTER_INSET) - start) / step;
  const t = Math.min(reach(from[0], dx), reach(from[1], dy));
  const [x, y] = [from[0] + dx * t, from[1] + dy * t];
  // Arrows for each eighth of a turn, starting from right and going
  // counterclockwise, as the panel's y runs down.
  const arrows = ["→", "↗", "↑", "↖", "←", "↙", "↓", "↘"];
  const eighth = Math.round(Math.atan2(-dy, dx) / (Math.PI / 4));
  const arrow = arrows[(eighth + 8) % 8];
  const pointsLeft = dx < -Math.abs(dy) / 2;
  const pointsRight = dx > Math.abs(dy) / 2;
  const anchor = pointsRight ? "end" : pointsLeft ? "start" : "middle";
  const alongTop = anchor === "middle";
  const withArrow = pointsLeft ? `${arrow} ${text}` : `${text} ${arrow}`;
  const halfWidth =
    boxOf({ x: 0, y: 0, text: withArrow, anchor }, CLOSE_UP_NAME_SIZE).right +
    1;
  return [0, -8, 8, -16, 16, -24, 24].map((shift) => ({
    x: round(alongTop ? clamp(x + shift, halfWidth, PANEL - halfWidth) : x),
    y: round(
      clamp(
        y + 1.5 + (alongTop ? 0 : shift),
        POINTER_INSET + 3,
        PANEL - POINTER_INSET,
      ),
    ),
    text: withArrow,
    anchor,
  }));
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

/**
 * An SVG transform that lays a photograph `width` by `height` pixels where
 * `placePixel` puts its pixels, by how one step across and one down its
 * middle move.
 */
function photoTransform(
  placePixel: (x: number, y: number) => Point,
  width: number,
  height: number,
) {
  const [cx, cy] = placePixel(width / 2, height / 2);
  const [ax, ay] = placePixel(width / 2 + 1, height / 2);
  const [dx, dy] = placePixel(width / 2, height / 2 + 1);
  const across = [ax - cx, ay - cy];
  const down = [dx - cx, dy - cy];
  const matrix = [
    ...across,
    ...down,
    cx - (across[0] * width) / 2 - (down[0] * height) / 2,
    cy - (across[1] * width) / 2 - (down[1] * height) / 2,
  ];
  return `matrix(${matrix.map((value) => Number(value.toPrecision(6))).join(" ")})`;
}

/**
 * A square area of the horizon view around a photograph, enlarged, with the
 * fainter stars, the photograph in its frame and the figure of
 * `constellation`, given by its abbreviation. It takes in `landmark` too
 * when it's near enough, or else points toward it.
 * It's the same way up as the horizon view, since it's part of it.
 */
export function closeUp(
  solve: PlateSolve,
  width: number,
  height: number,
  constellation: string,
  latitude: number,
  landmark?: Landmark,
): CloseUp {
  const ground = groundAround(solve, width, height, latitude);
  const { middle: target, perDegree } = ground;
  const outline = frameOutline(solve, width, height)
    .map(ground.place)
    .filter((point) => point !== undefined);
  const longest = Math.max(
    Math.max(...outline.map(([x]) => x)) - Math.min(...outline.map(([x]) => x)),
    Math.max(...outline.map(([, y]) => y)) -
      Math.min(...outline.map(([, y]) => y)),
  );
  const usual = Math.max(MIN_SPAN, (ZOOM * longest) / perDegree) * perDegree;
  const reach = reachFor(
    outline,
    target,
    usual,
    perDegree,
    landmark && ground.place(landmark.point),
  );
  const { size } = reach;
  const span = size / perDegree;
  const grow = Math.max(1, SMALLEST_FRAME_IN_VIEW / longest);
  const frameInView = outline.map(([x, y]): Point => [
    target[0] + (x - target[0]) * grow,
    target[1] + (y - target[1]) * grow,
  ]);
  const area: CloseUpArea = {
    x: reach.middle[0] - size / 2,
    y: reach.middle[1] - size / 2,
    size,
  };
  const enlarge = ([x, y]: Point): Point => [
    ((x - area.x) * PANEL) / size,
    ((y - area.y) * PANEL) / size,
  ];
  const place = (point: Point) => {
    const placed = ground.place(point);
    return placed && enlarge(placed);
  };

  const faintest = faintestFor(span);
  const stars: Circle[] = [];
  for (const [ra, dec, magnitude] of brightStars) {
    if (magnitude > faintest) continue;
    const placed = place([ra, dec]);
    if (placed && inPanel(...placed, 3))
      stars.push({
        x: round(placed[0]),
        y: round(placed[1]),
        r: starRadius(magnitude, faintest, STAR_STEP),
      });
  }

  const frame = outline.map(enlarge);
  const xs = frame.map(([x]) => x);
  const ys = frame.map(([, y]) => y);
  const frameBox = {
    left: Math.min(...xs) - 1,
    right: Math.max(...xs) + 1,
    top: Math.min(...ys) - 1,
    bottom: Math.max(...ys) + 1,
  };
  const middle = enlarge(target);

  const landmarkAt = landmark && place(landmark.point);
  const landmarkBox = landmarkAt && {
    left: landmarkAt[0] - 3,
    right: landmarkAt[0] + 3,
    top: landmarkAt[1] - 3,
    bottom: landmarkAt[1] + 3,
  };
  const figureLines = Object.values(figures)
    .flat()
    .map((line) => line.map(place));
  const compass = compassCorner(
    [frameBox, ...(landmarkBox ? [landmarkBox] : [])],
    (box) =>
      stars.filter((star) => overlaps(box, circleBox(star))).length +
      (linesCross(figureLines, box) ? 3 : 0),
  );

  const names = namesFor({
    stars,
    frame,
    compass,
    place,
    latitude,
    landmark: landmark && {
      ...landmark,
      reached: reach.reaches,
      // A landmark beyond the panel can be behind the viewer, where the
      // view can't place it, so the pointer aims at a point partway there.
      way: place(stepToward(ground.center, landmark.point, span / 2)),
    },
    middle,
  });

  return {
    span,
    area: {
      x: round(area.x),
      y: round(area.y),
      size: round(area.size),
    },
    stars,
    figure: pathOf(figures[constellation] ?? [], place),
    others: pathOf(
      Object.entries(figures)
        .filter(([name]) => name !== constellation)
        .flatMap(([, lines]) => lines),
      place,
    ),
    frame: outlinePath(frame),
    photo: photoTransform(
      (x, y) => place(pixelToSky(solve, x, y))!,
      width,
      height,
    ),
    photoSize: round(
      Math.max(
        frameBox.right - frameBox.left - 2,
        frameBox.bottom - frameBox.top - 2,
      ),
    ),
    compass: [round(compass.left), round(compass.top)],
    ring:
      frameBox.right - frameBox.left - 2 < SMALLEST_FRAME
        ? { x: round(middle[0]), y: round(middle[1]), r: SMALLEST_FRAME }
        : undefined,
    frameInView: outlinePath(frameInView),
    names,
  };
}

/**
 * The landmark "Finding it" starts from, whether the close-up takes it in,
 * and if not, a point in the panel in its direction.
 */
type PanelLandmark = Landmark & { reached: boolean; way?: Point };

/**
 * The names in the close-up, each clear of the others, the compass and the
 * photograph's frame. The landmark's goes first, so it always finds room:
 * beside it when the panel takes it in, or else at the panel's edge
 * pointing toward it from the photograph, at `middle`. Then the names of the
 * brighter stars, leaving out the landmark's own stars, such as Alcyone and
 * Atlas in the Pleiades.
 */
function namesFor({
  stars,
  frame,
  compass,
  place,
  latitude,
  landmark,
  middle,
}: {
  stars: Circle[];
  frame: Point[];
  compass: Box;
  place: (point: Point) => Point | undefined;
  latitude: number;
  landmark?: PanelLandmark;
  middle: Point;
}): Label[] {
  // A name can sit close beside the photograph's frame, but not across it
  // or inside it. A star on the photograph itself has nowhere clear beside
  // it, so its name only has to be mostly outside the frame, and clear of
  // its corners so it doesn't read as the photograph's label.
  const outsideFrame = (box: Box) =>
    !linesCross([[...frame, frame[0]]], box) &&
    !isInside([box.left, box.top], frame);
  const mostlyOutsideFrame = (box: Box) =>
    !isInside(
      [(box.left + box.right) / 2, (box.top + box.bottom) / 2],
      frame,
    ) &&
    frame.every(
      ([x, y]) =>
        x < box.left || x > box.right || y < box.top || y > box.bottom,
    );
  const placeName = namePlacer(
    [PANEL, PANEL],
    [
      { box: compass },
      ...stars
        .filter(({ r }) => r > 1.2)
        .map((star) => ({ box: circleBox(star), star })),
    ],
    outsideFrame,
  );
  const nameStar = (point: Point, name: string, acrossFrame = false) => {
    const placed = place(point);
    if (!placed || !inPanel(...placed) || !risesHighEnough(point, latitude))
      return [];
    const own = starAt(stars, placed);
    const [x, y] = placed;
    return placeName(
      besideStar(own ?? { x, y, r: 0 }, name),
      CLOSE_UP_NAME_SIZE,
      own,
      acrossFrame
        ? () => true
        : isInside(placed, frame)
          ? mostlyOutsideFrame
          : outsideFrame,
    );
  };
  // "Finding it" starts from the landmark, so its name goes in even if it
  // has to cross the photograph's frame.
  const nameLandmark = ({
    point,
    name,
    label,
    reached,
    way,
  }: PanelLandmark) => {
    const text = label ?? name;
    if (!reached)
      return way
        ? placeName(pointerTo(middle, way, text), CLOSE_UP_NAME_SIZE)
        : [];
    const beside = nameStar(point, text);
    return beside.length > 0 ? beside : nameStar(point, text, true);
  };

  return [
    ...(landmark ? nameLandmark(landmark) : []),
    ...starNames.flatMap(([ra, dec, , name]) =>
      landmark && separation([ra, dec], landmark.point) < 1
        ? []
        : nameStar([ra, dec], name),
    ),
  ];
}
