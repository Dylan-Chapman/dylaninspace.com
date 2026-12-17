/**
 * What the sky charts share: the stars and constellation figures they draw,
 * and drawing lines and stars in a panel, most of them square and 100 units
 * wide.
 */
import brightStarData from "@/utils/sky/bright-stars.json";
import figureData from "@/utils/sky/constellation-lines.json";
import starNameData from "@/utils/sky/star-names.json";
import { overlaps, type Box } from "@/utils/boxes";
import { starRadius } from "@/utils/sky/star-radius";

/** A right ascension and declination in degrees, or a place in a panel. */
export type Point = [number, number];
export type Lines = Record<string, Point[][]>;

/**
 * Each constellation's figure, by its IAU abbreviation, as lines of right
 * ascensions and declinations. TypeScript reads JSON's pairs as arrays of
 * any length.
 */
export const figures = figureData as unknown as Lines;

/** The lines of every constellation's figure but `constellation`'s. */
export const otherFigures = (constellation: string) =>
  Object.entries(figures)
    .filter(([name]) => name !== constellation)
    .flatMap(([, lines]) => lines);

/**
 * The stars brighter than magnitude 6.5, brightest first, each its right
 * ascension, declination and magnitude.
 */
export const brightStars = brightStarData as [number, number, number][];

/**
 * The stars brighter than magnitude 4 that have names, brightest first, each
 * its right ascension, declination, magnitude and name.
 */
export const starNames = starNameData as [number, number, number, string][];

/** The side of each panel's square, in the SVG's units. */
export const PANEL = 100;

/** A circle, with its middle and radius in the SVG's units. */
export interface Circle {
  x: number;
  y: number;
  r: number;
}

/**
 * The key a name shares with the star or the lines it names, so a chart can
 * highlight the two together when either is pointed at or focused.
 */
export const pairKey = (named: "star" | "lines", name: string) =>
  `${named}-${name
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;

/** A star in a chart, and the key it shares with its name if it has one. */
export interface Star extends Circle {
  pair?: string;
}

/** Lines in a chart as an SVG path, and the key they share with their name. */
export interface ChartLines {
  d: string;
  pair?: string;
}

export const round = (value: number) => Math.round(value * 100) / 100;

export const clamp = (value: number, low: number, high: number) =>
  Math.min(Math.max(value, low), high);

/** Whether a place is inside a square panel, or within `slack` of it. */
export const inPanel = ([x, y]: Point, slack = 0) =>
  x >= -slack && x <= PANEL + slack && y >= -slack && y <= PANEL + slack;

const RADIANS = Math.PI / 180;

/** How far apart two points on the sky are, in degrees. */
export function separation([ra0, dec0]: Point, [ra1, dec1]: Point) {
  const cosine =
    Math.sin(dec0 * RADIANS) * Math.sin(dec1 * RADIANS) +
    Math.cos(dec0 * RADIANS) *
      Math.cos(dec1 * RADIANS) *
      Math.cos((ra1 - ra0) * RADIANS);
  return Math.acos(Math.min(1, Math.max(-1, cosine))) / RADIANS;
}

const unitVector = ([ra, dec]: Point) => [
  Math.cos(dec * RADIANS) * Math.cos(ra * RADIANS),
  Math.cos(dec * RADIANS) * Math.sin(ra * RADIANS),
  Math.sin(dec * RADIANS),
];

/**
 * The point `degrees` along the shortest way across the sky from `from`
 * toward `to`, or `to` itself if that's nearer.
 */
export function stepToward(from: Point, to: Point, degrees: number): Point {
  const whole = separation(from, to);
  if (whole <= degrees) return to;
  const [a, b] = [unitVector(from), unitVector(to)];
  const sine = Math.sin(whole * RADIANS);
  const [wa, wb] = [
    Math.sin((whole - degrees) * RADIANS) / sine,
    Math.sin(degrees * RADIANS) / sine,
  ];
  const [x, y, z] = a.map((value, i) => wa * value + wb * b[i]);
  const ra = Math.atan2(y, x) / RADIANS;
  return [(ra + 360) % 360, Math.asin(Math.max(-1, Math.min(1, z))) / RADIANS];
}

/**
 * A piece of text in a drawing, and which end of it is at x, as SVG's
 * text-anchor gives it.
 */
export interface Label {
  x: number;
  y: number;
  text: string;
  anchor: "start" | "middle" | "end";
  /** The key it shares with the star or lines it names. */
  pair?: string;
}

/** Labels that all name the same thing, given by its key. */
export const pairedWith = (labels: Label[], pair: string) =>
  labels.map((label) => ({ ...label, pair }));

// How wide a letter is, as a share of the font size. Garamond's letters
// average a little under half, measured on the star names; every monospaced
// letter is 0.6.
const LETTER_WIDTH = { serif: 0.46, mono: 0.6 };

/** How far a letter reaches above the baseline, as a share of the font size. */
export const ASCENT = 0.75;
/** How far a letter reaches below the baseline, as a share of the font size. */
export const DESCENT = 0.25;

/** About the box a label covers in a font size, from its baseline. */
export function boxOf(
  { x, y, text, anchor }: Label,
  size: number,
  font: keyof typeof LETTER_WIDTH = "serif",
): Box {
  const width = text.length * size * LETTER_WIDTH[font];
  const left =
    anchor === "start" ? x : anchor === "end" ? x - width : x - width / 2;
  return {
    left,
    right: left + width,
    top: y - size * ASCENT,
    bottom: y + size * DESCENT,
  };
}

/**
 * The box a label of capitals or digits covers in a monospaced font, with
 * `padding` all round. They stop at the baseline.
 */
export function capitalsBoxOf(label: Label, size: number, padding: number) {
  const { left, right, top } = boxOf(label, size, "mono");
  return boundsOf(
    [
      [left, top],
      [right, label.y],
    ],
    padding,
  );
}

/** The box around some points, with `padding` all round. */
export function boundsOf(points: Point[], padding = 0): Box {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return {
    left: Math.min(...xs) - padding,
    right: Math.max(...xs) + padding,
    top: Math.min(...ys) - padding,
    bottom: Math.max(...ys) + padding,
  };
}

/** Whether a straight piece of a line crosses a box or touches it. */
const segmentCrosses = (from: Point, to: Point, box: Box) =>
  clipSegment(from, to, box) !== undefined;

/** The part of a straight piece of a line inside a box, if any. */
export function clipSegment(
  [x0, y0]: Point,
  [x1, y1]: Point,
  box: Box,
): [Point, Point] | undefined {
  // Clips the piece to each side of the box in turn, as the fraction of
  // its length from its start, and checks something is left.
  const dx = x1 - x0;
  const dy = y1 - y0;
  let from = 0;
  let to = 1;
  for (const [step, room] of [
    [-dx, x0 - box.left],
    [dx, box.right - x0],
    [-dy, y0 - box.top],
    [dy, box.bottom - y0],
  ]) {
    if (step === 0) {
      if (room < 0) return undefined;
      continue;
    }
    const at = room / step;
    if (step < 0) from = Math.max(from, at);
    else to = Math.min(to, at);
    if (from > to) return undefined;
  }
  return [
    [x0 + dx * from, y0 + dy * from],
    [x0 + dx * to, y0 + dy * to],
  ];
}

/**
 * Whether any of some lines, already placed in a drawing, crosses a box. A
 * line's missing points break it, as they do where it's drawn.
 */
export const linesCross = (lines: (Point | undefined)[][], box: Box) =>
  lines.some((line) =>
    line.some((point, i) => {
      const next = line[i + 1];
      return point && next && segmentCrosses(point, next, box);
    }),
  );

/** How much of some lines, already placed in a drawing, lies inside a box. */
export const lengthInside = (lines: (Point | undefined)[][], box: Box) =>
  lines.reduce(
    (total, line) =>
      line.reduce((sum, point, i) => {
        const next = line[i + 1];
        const piece = point && next && clipSegment(point, next, box);
        return piece
          ? sum +
              Math.hypot(piece[1][0] - piece[0][0], piece[1][1] - piece[0][1])
          : sum;
      }, total),
    0,
  );

// What covering any star or bold line adds to a name's cost, more than the
// faint lines a name could cover anywhere in a chart.
const COVERS_BOLD = 1000;

/**
 * What a name costs where it covers a box: nothing where it's clear, more
 * for covering any star or `bold` line than any amount of `faint` line, and
 * within each, more the more it covers.
 */
export function costOfCovering({
  stars,
  bold,
  faint,
}: {
  stars: Circle[];
  bold: (Point | undefined)[][];
  faint: (Point | undefined)[][];
}) {
  return (box: Box) => {
    const covered =
      lengthInside(bold, box) +
      stars
        .filter((star) => overlaps(box, circleBox(star)))
        .reduce((sum, { r }) => sum + 2 * r, 0);
    const faintCovered = lengthInside(faint, box);
    return covered > 0 ? COVERS_BOLD + covered + faintCovered : faintCovered;
  };
}

/**
 * What a name adds to its cost when it's cut off from the figure it names:
 * more than the faint lines a name could cover, less than covering a star or
 * a bold line.
 */
export const CUT_OFF = COVERS_BOLD / 2;

/**
 * Whether one of `lines` runs between a place and the nearest point of
 * `pieces`, cutting off a name there from the figure the pieces draw. A line
 * that only meets the figure, such as at a star they share, doesn't count.
 */
export function isCutOff(
  at: Point,
  pieces: [Point, Point][],
  lines: (Point | undefined)[][],
) {
  const nearest = pieces
    .map((piece) => nearestPointOn(piece, at))
    .reduce<Point | undefined>(
      (best, point) =>
        best && distance(best, at) <= distance(point, at) ? best : point,
      undefined,
    );
  return (
    nearest !== undefined &&
    lines.some((line) =>
      line.some((point, i) => {
        const next = line[i + 1];
        return point && next && segmentsCross(at, nearest, point, next);
      }),
    )
  );
}

/** The middle of a box. */
export const midpointOfBox = ({ left, right, top, bottom }: Box): Point => [
  (left + right) / 2,
  (top + bottom) / 2,
];

/** How far apart two places in a drawing are. */
export const distance = ([x0, y0]: Point, [x1, y1]: Point) =>
  Math.hypot(x1 - x0, y1 - y0);

function nearestPointOn([from, to]: [Point, Point], at: Point): Point {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const along =
    ((at[0] - from[0]) * dx + (at[1] - from[1]) * dy) / (dx * dx + dy * dy);
  const t = Number.isFinite(along) ? clamp(along, 0, 1) : 0;
  return [from[0] + t * dx, from[1] + t * dy];
}

// Whether two pieces cross each other, not counting where one only touches
// the other or lies along it. A point within rounding error of a piece's line
// counts as on it, since a nearest point worked out on a piece rarely lands
// on its line exactly.
function segmentsCross(a: Point, b: Point, c: Point, d: Point) {
  const side = (p: Point, q: Point, r: Point) => {
    const turn = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    return Math.abs(turn) < ROUNDING_ERROR ? 0 : Math.sign(turn);
  };
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

const ROUNDING_ERROR = 1e-6;

/** The box a circle covers. */
export const circleBox = ({ x, y, r }: Circle): Box => ({
  left: x - r,
  right: x + r,
  top: y - r,
  bottom: y + r,
});

/** Whether a straight piece of a line could cross a panel of a size. */
function crossesPanel(
  [x0, y0]: Point,
  [x1, y1]: Point,
  [width, height]: Point,
) {
  return (
    Math.max(x0, x1) >= 0 &&
    Math.min(x0, x1) <= width &&
    Math.max(y0, y1) >= 0 &&
    Math.min(y0, y1) <= height
  );
}

/**
 * Lines on the sky as an SVG path, placed in a panel by `place`, which
 * leaves out a point it can't draw. Only the pieces that could cross the
 * panel are kept, so the page doesn't hold lines nobody sees.
 */
export function pathOf(
  lines: Point[][],
  place: (point: Point) => Point | undefined,
  size: Point = [PANEL, PANEL],
) {
  let path = "";
  for (const line of lines) {
    let drawing = false;
    const placed = line.map(place);
    for (let i = 1; i < placed.length; i++) {
      const from = placed[i - 1];
      const to = placed[i];
      if (!from || !to || !crossesPanel(from, to, size)) {
        drawing = false;
        continue;
      }
      if (!drawing) path += `M${round(from[0])} ${round(from[1])}`;
      path += `L${round(to[0])} ${round(to[1])}`;
      drawing = true;
    }
  }
  return path;
}

/** A closed outline, already placed in the panel, as an SVG path. */
export const outlinePath = (points: Point[]) =>
  points
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${round(x)} ${round(y)}`)
    .join("") + "Z";

/** A flat transform, listed in the order SVG's matrix() takes. */
export type Matrix = [
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  f: number,
];

/**
 * The transform that lays a photograph `width` by `height` pixels where
 * `placePixel` puts its pixels, by how one step across and one down its
 * middle move. It's exact at the photograph's middle and close enough
 * elsewhere for any field a chart shows.
 */
export function matrixLaying(
  placePixel: (x: number, y: number) => Point,
  width: number,
  height: number,
): Matrix {
  const [cx, cy] = placePixel(width / 2, height / 2);
  const [ax, ay] = placePixel(width / 2 + 1, height / 2);
  const [dx, dy] = placePixel(width / 2, height / 2 + 1);
  const across = [ax - cx, ay - cy];
  const down = [dx - cx, dy - cy];
  return [
    across[0],
    across[1],
    down[0],
    down[1],
    cx - (across[0] * width) / 2 - (down[0] * height) / 2,
    cy - (across[1] * width) / 2 - (down[1] * height) / 2,
  ];
}

/**
 * The bright stars down to magnitude `faintest` that `place` puts in a
 * drawing, as circles that grow by `step` for each magnitude brighter.
 * `place` leaves out a star by putting it nowhere.
 */
export function placeStars(
  place: (point: Point) => Point | undefined,
  faintest: number,
  step?: number,
): Circle[] {
  return brightStars.flatMap(([ra, dec, magnitude]) => {
    const placed = magnitude <= faintest ? place([ra, dec]) : undefined;
    return placed
      ? [
          {
            x: round(placed[0]),
            y: round(placed[1]),
            r: starRadius(magnitude, faintest, step),
          },
        ]
      : [];
  });
}

// A name can cover a star drawn this small, in the SVG's units, but not a
// bigger one.
const SMALL_STAR = 1.2;

interface PlacerOptions {
  /** Rules out more places for a name. */
  isClear?: (box: Box) => boolean;
  /**
   * How bad a place is for a name, such as for covering lines: 0 for a
   * place that's free, and more for a worse one.
   */
  cost?: (box: Box) => number;
}

// How far up or down a name can move, as a share of its size.
const NUDGES = [-0.75, -0.5, -0.25, 0.25, 0.5, 0.75];

/**
 * A name's place moved a little up or down, so it can slip between stars
 * or past the end of a line.
 */
export const nudgesOf = (label: Label, size: number): Label[] =>
  NUDGES.map((nudge) => ({ ...label, y: round(label.y + nudge * size) }));

/**
 * Places names one at a time in a drawing `size` wide and tall. Each goes on
 * the first of its sides that costs least, among those where it stays inside
 * and covers nothing placed before it: no other name, none of `boxes` and no
 * star but the smallest of `stars`. When none of its sides is free, it also
 * tries each a little higher or lower.
 */
export function namePlacer(
  [width, height]: Point,
  stars: Circle[],
  boxes: Box[],
  { isClear = () => true, cost = () => 0 }: PlacerOptions = {},
) {
  const taken: { box: Box; star?: Circle }[] = [
    ...boxes.map((box) => ({ box })),
    ...stars
      .filter(({ r }) => r > SMALL_STAR)
      .map((star) => ({ box: circleBox(star), star })),
  ];
  const named = new Map<Circle, string>();
  const placeFirstClear = (
    sides: Label[],
    size: number,
    isClearHere: (box: Box) => boolean,
    costHere: (box: Box) => number,
    own?: Circle,
  ): Label[] => {
    const fits = (label: Label) => {
      const box = boxOf(label, size);
      return (
        box.left > 0 &&
        box.right < width &&
        box.top > 0 &&
        box.bottom < height &&
        isClearHere(box) &&
        taken.every(
          (other) => (own && other.star === own) || !overlaps(box, other.box),
        )
      );
    };
    const cheapest = (labels: Label[]) => {
      let label: Label | undefined;
      let least = Infinity;
      for (const side of labels) {
        if (!fits(side)) continue;
        const sideCost = costHere(boxOf(side, size));
        if (sideCost < least) [label, least] = [side, sideCost];
        if (sideCost === 0) break;
      }
      return { label, least };
    };
    let { label, least } = cheapest(sides);
    if (least > 0) {
      const nudged = cheapest(sides.flatMap((side) => nudgesOf(side, size)));
      if (nudged.least < least) label = nudged.label;
    }
    if (label) taken.push({ box: boxOf(label, size) });
    return label ? [label] : [];
  };
  /**
   * Places a name beside the star drawn at `at`, which it can cover, or
   * beside `at` itself when no star is drawn there. A name given a `pair`
   * shares it with that star and the stars drawn at `members`, and with
   * nothing when there's no star at `at`.
   */
  const beside = (
    at: Point,
    text: string,
    size: number,
    { isClear: isClearHere = isClear, pair, members = [] }: BesideOptions = {},
  ) => {
    const own = starAt(stars, at);
    const [x, y] = at;
    const labels = placeFirstClear(
      besideStar(own ?? { x, y, r: 0 }, text),
      size,
      isClearHere,
      cost,
      own,
    );
    if (!pair || !own) return labels;
    if (labels.length > 0)
      for (const star of [own, ...starsAt(stars, members)])
        named.set(star, pair);
    return pairedWith(labels, pair);
  };
  const place = (
    sides: Label[],
    size: number,
    {
      isClear: isClearHere = isClear,
      cost: costHere = cost,
    }: PlaceOptions = {},
  ) => placeFirstClear(sides, size, isClearHere, costHere);
  /** The stars, each named one with the key it shares with its name. */
  const pairedStars = (): Star[] =>
    stars.map((star) =>
      named.has(star) ? { ...star, pair: named.get(star) } : star,
    );
  return { place, beside, pairedStars };
}

interface PlaceOptions {
  /** Rules out places for this name in place of the drawing's own rule. */
  isClear?: (box: Box) => boolean;
  /** How bad a place is for this name, in place of the drawing's own rule. */
  cost?: (box: Box) => number;
}

interface BesideOptions {
  /** Rules out places for this name in place of the drawing's own rule. */
  isClear?: (box: Box) => boolean;
  /** The key the name shares with its star. */
  pair?: string;
  /**
   * Where every star of a group is, such as a cluster, so they all share
   * the name's key. A star the drawing leaves out is undefined.
   */
  members?: (Point | undefined)[];
}

/**
 * The sides of a star a name can go on: right, left, above and below, then
 * the four corners between them.
 */
export function besideStar({ x, y, r }: Circle, text: string): Label[] {
  const gap = r + 1;
  const corner = gap * 0.7;
  return [
    { x: round(x + gap), y: round(y + 1.2), text, anchor: "start" },
    { x: round(x - gap), y: round(y + 1.2), text, anchor: "end" },
    { x: round(x), y: round(y - gap - 0.6), text, anchor: "middle" },
    { x: round(x), y: round(y + gap + 3), text, anchor: "middle" },
    { x: round(x + corner), y: round(y - corner), text, anchor: "start" },
    { x: round(x - corner), y: round(y - corner), text, anchor: "end" },
    { x: round(x + corner), y: round(y + corner + 2.4), text, anchor: "start" },
    { x: round(x - corner), y: round(y + corner + 2.4), text, anchor: "end" },
  ];
}

/**
 * The star drawn at a place, if there's one: the nearest within half a unit,
 * since on a wide view the stars of a cluster can be closer than that.
 */
export function starAt(stars: Circle[], [x, y]: Point) {
  let nearest: Circle | undefined;
  let least = 0.5;
  for (const star of stars) {
    const away = Math.hypot(star.x - x, star.y - y);
    if (away < least) [nearest, least] = [star, away];
  }
  return nearest;
}

/**
 * The stars drawn at the given places, skipping places with no star or no
 * position.
 */
export const starsAt = (stars: Circle[], places: (Point | undefined)[]) =>
  places.flatMap((at) => {
    const star = at && starAt(stars, at);
    return star ? [star] : [];
  });
