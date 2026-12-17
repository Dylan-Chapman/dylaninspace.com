/**
 * The sky the 3D view's trip starts from and closes in through: the first
 * panel of the finder chart, in the same units, reaching past its edges so
 * it fills a stage of any shape, with the transform that lays the
 * photograph onto it.
 */
import type { Box } from "@/utils/boxes";
import {
  boxOf,
  brightStars,
  figures,
  matrixLaying,
  otherFigures,
  pairKey,
  PANEL,
  starAt,
  starNames,
  starsAt,
  type Label,
  type Matrix,
  type Point,
} from "@/utils/sky/chart";
import { whenHighest } from "@/utils/sky/best-seen";
import { CLOSE_UP_NAME_SIZE } from "@/utils/sky/close-up-names";
import { closeUp, type CloseUp } from "@/utils/sky/finder-chart";
import { highestAltitude } from "@/utils/sky/horizon";
import {
  COMPASS_LETTER_SIZE,
  FAINTEST as PANEL_FAINTEST,
  HORIZON,
  NAME_SIZE,
  PHOTOGRAPH_NAME_SIZE,
  STAR_NAME_SIZE,
  WIDE,
  groundView,
  horizonView,
  patternsBeside,
} from "@/utils/sky/horizon-view";
import { namedStars, patterns } from "@/utils/sky/landmarks";
import { isInside } from "@/utils/sky/outline";
import { skyPosition } from "@/utils/sky/sky-position";
import { pixelToSky, type PlateSolve } from "@/utils/stars";

/**
 * An object that never climbs higher than this, in degrees, gets no trip:
 * from the site it stays in the haze just above the hills.
 */
const LOWEST_FOR_TRIP = 10;

/**
 * Whether a photograph gets a trip: it has to climb high enough, and it
 * can't be mirrored on the sky, since the trip only zooms and turns, so it
 * couldn't arrive at the view from Earth. The photograph's y runs down, so
 * one that isn't mirrored has a plate solve with a positive determinant.
 */
export function hasTrip(
  solve: PlateSolve,
  width: number,
  height: number,
  latitude: number,
) {
  const [, dec] = pixelToSky(solve, width / 2, height / 2);
  const mirrored = solve.CD1_1 * solve.CD2_2 - solve.CD1_2 * solve.CD2_1 < 0;
  return !mirrored && highestAltitude(dec, latitude) >= LOWEST_FOR_TRIP;
}

// How far past the first panel's edges the trip's sky reaches, in its units:
// enough to fill a phone held upright, where the panel fills only the width,
// and an ultrawide screen, where it fills only the height. Upright, that's
// past the zenith, so it reaches farther behind the viewer than the panel,
// though not so far that the stars there spread far apart.
const REACH_SIDE = 100;
const REACH_BEHIND = 0.8;
// The faintest stars the trip draws: every star the close-up can show.
const FAINTEST_IN_TRIP = 6.5;

/** Lines drawn together, as runs of points, and the key they share with their name. */
interface TripLines {
  runs: Point[][];
  pair?: string;
}

export interface TripSky {
  facing: "south" | "north";
  /** The month the photograph is highest in the evening, such as "February". */
  month: string;
  /** The stars, each its place and magnitude, and a named one the key it shares with its name. */
  stars: [x: number, y: number, magnitude: number, pair?: string][];
  /** How high the stars reach, as the view's y. */
  top: number;
  /**
   * The lines of the photograph's constellation, of the patterns people
   * know, and of every other constellation, grouped as the first panel
   * groups them. A line is broken where it dips below the horizon.
   */
  lines: { figure: TripLines[]; patterns: TripLines[]; others: TripLines[] };
  /**
   * The first panel's own names, each with what it names, and for a star's
   * name, where the star is, so the name can stay beside it however large
   * the trip draws the sky. A name of the landmark or its pattern is marked
   * as the `landmark`'s. When the panel had no room for the landmark's name,
   * it's added `late`, at its star, with the star's `magnitude` so it can be
   * drawn clear of the star, to show once the trip has made room for it.
   * The close-up's star names that the panel doesn't have are added the
   * same way and marked `closeUp`, to show as the trip reaches the
   * close-up's area, all but those of stars on the photograph, which go
   * under it as it grows, each with how far it sits from its star there,
   * `offset`, in multiples of its size. The photograph's name says which
   * `side` of the frame the panel puts it on, across and down, each -1, 0 or
   * 1, so it can stay beside the frame as the trip draws it.
   */
  names: (Label & {
    kind: "star" | "pattern" | "photograph";
    landmark?: true;
    of?: Point;
    late?: true;
    closeUp?: true;
    offset?: Point;
    magnitude?: number;
    side?: Point;
  })[];
  /** How large the close-up's area is, in the view's units. */
  closeUpSize: number;
  /** Where the star "Finding it" starts from is, if it's in reach. */
  landmark?: Point;
  /** The compass points along the horizon. */
  compass: Label[];
  /** The first panel's size, and how far down it the horizon is, in its units. */
  panel: { width: number; height: number; horizon: number };
  /**
   * The sizes the first panel draws its names and compass points at, in its
   * units, and its faintest stars, and the size the close-up draws its
   * names at, in its own.
   */
  drawn: {
    nameSize: number;
    starNameSize: number;
    photographNameSize: number;
    closeUpNameSize: number;
    compassSize: number;
    faintest: number;
  };
  /** How many of the view's units a degree of sky is at the photograph. */
  perDegree: number;
  /** The transform that lays the photograph's pixels onto the view. */
  photo: Matrix;
}

const rounded = (value: number) => Math.round(value * 1000) / 1000;

/**
 * Which side of `frame` a name `size` high is on, across and down, each -1,
 * 0 or 1. Across follows how the name is aligned, as names beside a star
 * start right of it, end left of it or center on it.
 */
export function sideOf(name: Label, size: number, frame: Box): Point {
  const across = { start: 1, middle: 0, end: -1 }[name.anchor];
  const { top, bottom } = boxOf(name, size);
  const down = top >= frame.bottom ? 1 : bottom <= frame.top ? -1 : 0;
  return [across, down];
}

/**
 * The trip's sky for a photograph `width` by `height` pixels and titled
 * `title`: the first panel's view facing it, with the panel's names, placed
 * as the panel places them for `closeUp`.
 */
function tripSky(
  solve: PlateSolve,
  width: number,
  height: number,
  constellation: string,
  latitude: number,
  closeUp: CloseUp,
  title: string,
): TripSky {
  const center = pixelToSky(solve, width / 2, height / 2);
  const ground = groundView(
    center,
    latitude,
    closeUp.landmark?.point,
    REACH_BEHIND,
  );
  const view = horizonView(center, constellation, latitude, closeUp, title);
  const inReach = ([x, y]: Point) =>
    x >= -REACH_SIDE && x <= WIDE + REACH_SIDE && y <= HORIZON;
  const place = (point: Point) => {
    const placed = ground.place(point);
    return placed && inReach(placed) ? placed : undefined;
  };

  const runsOf = (lines: Point[][]) =>
    lines.flatMap((line) => {
      const runs: Point[][] = [[]];
      for (const point of line) {
        const placed = place(point);
        if (placed) runs.at(-1)!.push([rounded(placed[0]), rounded(placed[1])]);
        else if (runs.at(-1)!.length > 0) runs.push([]);
      }
      return runs.filter((run) => run.length > 1);
    });

  const landmark = closeUp.landmark;
  const landmarkPattern = patterns.find(
    ({ name }) => name === landmark?.pattern,
  );
  const landmarkKeys = [
    landmark && pairKey("star", landmark.label ?? landmark.name),
    landmarkPattern && pairKey("lines", landmarkPattern.name),
  ];
  const landmarkOf = (label: Label) =>
    landmarkKeys.includes(label.pair) ? { landmark: true as const } : {};
  const namedStarWith = (pair?: string) =>
    namedStars.find(
      ({ name, label = name }) => pairKey("star", label) === pair,
    );

  const names = [
    ...view.names.map((label) => ({
      ...label,
      kind: "pattern" as const,
      ...landmarkOf(label),
    })),
    ...view.starNames.map((label) => {
      const star = namedStarWith(label.pair);
      const at = star && ground.place(star.point);
      return {
        ...label,
        kind: "star" as const,
        ...landmarkOf(label),
        ...(at && { of: [rounded(at[0]), rounded(at[1])] as Point }),
      };
    }),
  ];
  const landmarkAt = landmark && place(landmark.point);
  const lateName = names.some(({ landmark }) => landmark)
    ? []
    : landmarkAt
      ? [
          {
            x: rounded(landmarkAt[0]),
            y: rounded(landmarkAt[1]),
            text: landmark.label ?? landmark.name,
            pair: pairKey("star", landmark.label ?? landmark.name),
            anchor: "start" as const,
            kind: "star" as const,
            landmark: true as const,
            late: true as const,
            magnitude: landmark.magnitude,
          },
        ]
      : [];

  const photo = matrixLaying(
    (x, y) => ground.placeAnywhere(pixelToSky(solve, x, y))!,
    width,
    height,
  );
  const [a, b, c, d, e, f] = photo;
  const photoCorners = [
    [0, 0],
    [width, 0],
    [width, height],
    [0, height],
  ].map(([x, y]): Point => [a * x + c * y + e, b * x + d * y + f]);

  const photographName =
    view.photographName && closeUp.frameBoundsInView
      ? [
          {
            ...view.photographName,
            kind: "photograph" as const,
            side: sideOf(
              view.photographName,
              PHOTOGRAPH_NAME_SIZE,
              closeUp.frameBoundsInView,
            ),
          },
        ]
      : [];
  const panelNames = [...names, ...lateName, ...photographName];
  const closeUpNames = closeUp.names.flatMap((label) => {
    if (!label.pair || panelNames.some(({ pair }) => pair === label.pair))
      return [];
    const named = starNames.find(
      ([, , , name]) => pairKey("star", name) === label.pair,
    );
    const star = named
      ? { point: [named[0], named[1]] as Point, magnitude: named[2] }
      : landmarkKeys[0] === label.pair
        ? landmark
        : undefined;
    const at = star && place(star.point);
    const drawn = closeUp.stars.find(({ pair }) => pair === label.pair);
    return at && drawn && !isInside(at, photoCorners)
      ? [
          {
            x: rounded(at[0]),
            y: rounded(at[1]),
            text: label.text,
            pair: label.pair,
            anchor: label.anchor,
            offset: [
              rounded((label.x - drawn.x) / CLOSE_UP_NAME_SIZE),
              rounded((label.y - drawn.y) / CLOSE_UP_NAME_SIZE),
            ] as Point,
            kind: "star" as const,
            ...landmarkOf(label),
            late: true as const,
            closeUp: true as const,
            magnitude: star.magnitude,
          },
        ]
      : [];
  });

  const stars = brightStars.flatMap(([ra, dec, magnitude]) => {
    const placed = magnitude <= FAINTEST_IN_TRIP && place([ra, dec]);
    return placed
      ? [[rounded(placed[0]), rounded(placed[1]), magnitude] as const]
      : [];
  }) as TripSky["stars"];
  // Each star's name shares its key with the star it was placed beside, and
  // a group's name with each of its members.
  const circles = stars.map(([x, y]) => ({ x, y, r: 0 }));
  const allNames: TripSky["names"] = [...panelNames, ...closeUpNames];
  for (const name of allNames) {
    const own =
      name.kind === "star" && starAt(circles, name.of ?? [name.x, name.y]);
    if (!own || !name.pair) continue;
    const members = (namedStarWith(name.pair)?.members ?? []).map(place);
    for (const star of [own, ...starsAt(circles, members)])
      stars[circles.indexOf(star)][3] = name.pair;
  }

  // Lines are paired with a name only when the first panel names them.
  const named = (pair?: string) =>
    pair && names.some((name) => name.pair === pair) ? { pair } : {};
  const linesOf = (lines: Point[][], pair?: string): TripLines[] => {
    const runs = runsOf(lines);
    return runs.length > 0 ? [{ runs, ...named(pair) }] : [];
  };

  const middle = ground.placeAnywhere(center)!;
  const north = ground.placeAnywhere([center[0], center[1] + 1])!;

  return {
    facing: ground.facing,
    month: whenHighest(...center, latitude)!.month,
    stars,
    top: Math.min(...stars.map(([, y]) => y)),
    lines: {
      figure: linesOf(figures[constellation] ?? [], view.figure.pair),
      patterns: patternsBeside(constellation).flatMap(({ name, lines }) =>
        linesOf(lines, pairKey("lines", name)),
      ),
      others: linesOf(otherFigures(constellation)),
    },
    names: allNames,
    ...(landmarkAt && {
      landmark: [rounded(landmarkAt[0]), rounded(landmarkAt[1])] as Point,
    }),
    compass: view.compass,
    closeUpSize: closeUp.area.size,
    panel: { width: WIDE, height: PANEL, horizon: HORIZON },
    drawn: {
      nameSize: NAME_SIZE,
      starNameSize: STAR_NAME_SIZE,
      photographNameSize: PHOTOGRAPH_NAME_SIZE,
      closeUpNameSize: CLOSE_UP_NAME_SIZE,
      compassSize: COMPASS_LETTER_SIZE,
      faintest: PANEL_FAINTEST,
    },
    perDegree: Math.hypot(north[0] - middle[0], north[1] - middle[1]),
    photo,
  };
}

/**
 * The trip's sky for a photograph, with the same constellation, landmark and
 * names as its "In the sky" section, or nothing if it gets no trip.
 */
export function tripSkyFor(
  solve: PlateSolve,
  width: number,
  height: number,
  latitude: number,
  title: string,
) {
  const position = skyPosition(solve, width, height, latitude);
  if (!hasTrip(solve, width, height, latitude)) return undefined;
  const constellation = position.constellations[0];
  const enlarged = closeUp(
    solve,
    width,
    height,
    constellation,
    latitude,
    position.finding?.from,
  );
  return tripSky(
    solve,
    width,
    height,
    constellation,
    latitude,
    enlarged,
    title,
  );
}
