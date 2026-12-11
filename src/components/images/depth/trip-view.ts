/**
 * Where the trip in from the ground puts the first panel's sky and the
 * photograph on the stage, from the ground at its start to the view from
 * Earth at its end.
 */
import type { Matrix, Point } from "@/utils/sky/chart";
import type { TripSky } from "@/utils/sky/trip-sky";

// How far the hills rise above the horizon, in the view's units, at most.
const HILLS = 7;
// The turn to put the photograph the way up it is from Earth starts once the
// hills and the landmark are off the stage and ends at this much of the zoom,
// measured in how many times larger the sky is drawn, so it's over well before
// arriving. It always starts early enough to take at least half of what's
// left, and never later than this much of the zoom.
const TURNED_BY = 0.9;
const TURN_STARTS_BY = 0.7;
// Room kept at the stage's edges for the landmark's name, in CSS pixels, and
// never more than a quarter of the stage.
const NAME_ROOM_SIDE = 110;
const NAME_ROOM_TOP = 70;
// The view leans toward the landmark once the two are this far apart, in how
// many times the room there is beside the photograph's middle, and leans
// fully by this far, moving the photograph at most this much of the room off
// the middle. It slides back to the photograph between the last two, which
// are far enough apart to look like a slow drift rather than a correction.
const LEAN_FROM = 0.8;
const LEANS_FULLY = 2;
const LEANS_AT_MOST = 0.6;
const RECENTERS_BY = 6;
// The first panel starts at least this share of the stage's height, so on a
// phone it's cut off at its sides rather than squeezed into a strip across
// the bottom. Chosen by eye on the samples on a phone.
const LEAST_START_HEIGHT = 0.7;
// The photograph's middle slides to the middle of the stage over this much
// of the trip.
const CENTERED_BY = 0.5;

/** How large the stage is, in CSS pixels. */
export interface Stage {
  width: number;
  height: number;
}

/** What the trip needs to know about the sky and the photograph. */
export interface TripSetting {
  /** The transform that lays the photograph's pixels onto the sky. */
  photo: Matrix;
  /** The photograph's size in pixels. */
  width: number;
  height: number;
  /** How high the sky's stars reach, as the view's y. */
  top: number;
  panel: TripSky["panel"];
  /** The star "Finding it" starts from, which the view keeps in sight while it can. */
  landmark?: Point;
  /** How many CSS pixels a pixel of the photograph spans from Earth. */
  fromEarth: number;
}

/**
 * Where the trip is: how much larger it draws the sky than the first panel
 * does, how far it has turned it, and how the sky and the photograph are
 * placed on the stage.
 */
export interface TripFrame {
  zoom: number;
  /** How many times its size from Earth the photograph is drawn. */
  photoSize: number;
  /** Where a point of the sky goes on the stage, from the stage's middle. */
  onStage: (x: number, y: number) => [number, number];
  /** How many CSS pixels a unit of the sky spans. */
  scale: number;
  /** The turn, in radians, clockwise on the stage. */
  turn: number;
  /**
   * The transform that moves the photograph from where it is from Earth to
   * where the trip shows it, in CSS pixels from the stage's middle.
   */
  photoOnStage: Matrix;
  /** The photograph's corners on the stage, from its top left, clockwise. */
  corners: Point[];
}

const smoothstep = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/**
 * Whether the trip can arrive at the view from Earth exactly: it can't when
 * the photograph is laid onto the sky mirrored, since it only zooms and turns.
 */
export const canArrive = ([a, b, c, d]: Matrix) => a * d - b * c > 0;

/**
 * Where the trip is at each point of it, `at`, from 0 on the ground to 1 at
 * the view from Earth, on a stage of `stage`'s size.
 */
export function tripView(setting: TripSetting, stage: Stage) {
  const { photo, width, height, top, panel, landmark, fromEarth } = setting;
  const [a, b, , , e, f] = photo;
  const size = Math.hypot(a, b);
  const angle = Math.atan2(b, a);
  const target = [
    a * (width / 2) + photo[2] * (height / 2) + e,
    b * (width / 2) + photo[3] * (height / 2) + f,
  ];

  // At the start the first panel's bottom edge is at the stage's bottom, and
  // a stage too tall for the sky above shows more ground below instead. When
  // the panel is cut off at its sides, it's centered on the photograph as far
  // as its edges allow.
  const startScale = Math.max(
    Math.min(stage.width / panel.width, stage.height / panel.height),
    (LEAST_START_HEIGHT * stage.height) / panel.height,
  );
  const halfTall = stage.height / 2 / startScale;
  const halfWide = Math.min(stage.width / 2 / startScale, panel.width / 2);
  const startMiddle = [
    Math.min(Math.max(target[0], halfWide), panel.width - halfWide),
    Math.max(panel.height - halfTall, top + halfTall),
  ];
  const endScale = fromEarth / size;
  const zoomed = endScale / startScale;
  const startOffset = [
    startScale * (target[0] - startMiddle[0]),
    startScale * (target[1] - startMiddle[1]),
  ];

  // The view leans from the photograph toward the landmark to keep it on the
  // stage while they're close, then drifts back to the photograph. How far it
  // leans depends only on the zoom, so the view moves along one smooth curve.
  const toLandmark = landmark
    ? [landmark[0] - target[0], landmark[1] - target[1]]
    : [0, 0];
  const room = [
    Math.max(stage.width / 2 - NAME_ROOM_SIDE, stage.width / 4),
    Math.max(stage.height / 2 - NAME_ROOM_TOP, stage.height / 4),
  ];
  // How far apart the two are, in rooms, for each CSS pixel a unit of the sky
  // spans. The view leans only before the turn, while the sky is still the
  // way up the first panel draws it.
  const apart = Math.max(
    Math.abs(toLandmark[0]) / room[0],
    Math.abs(toLandmark[1]) / room[1],
  );
  const leanAt = (scale: number) => {
    if (apart === 0) return 0;
    const far = Math.log(apart * scale);
    const leaning = smoothstep(Math.log(LEAN_FROM), Math.log(LEANS_FULLY), far);
    const recentering = smoothstep(
      Math.log(LEANS_FULLY),
      Math.log(RECENTERS_BY),
      far,
    );
    return (LEANS_AT_MOST * leaning * (1 - recentering)) / (apart * scale);
  };
  // Where the photograph's middle is on the stage before any turn: sliding
  // from the first panel's layout to the stage's middle, less the lean.
  const unturnedOffset = (trip: number, scale: number, leaning: number) => {
    const sliding = 1 - smoothstep(0, CENTERED_BY, trip);
    const lean = (1 - sliding) * leaning * leanAt(scale) * scale;
    return [
      startOffset[0] * sliding - lean * toLandmark[0],
      startOffset[1] * sliding - lean * toLandmark[1],
    ];
  };

  // Turn the shortest way round.
  const fullTurn = -angle;
  const halfDiagonal = Math.hypot(stage.width, stage.height) / 2;
  const hillsBelow = panel.horizon - HILLS - target[1];
  const hillsGone =
    (halfDiagonal + Math.hypot(...startOffset)) / (startScale * hillsBelow);
  const turnStart = Math.min(
    Math.max(Math.log(hillsGone), landmark ? Math.log(landmarkLeaves()) : 0),
    TURN_STARTS_BY * Math.log(zoomed),
  );
  const turnEnd = Math.max(
    TURNED_BY * Math.log(zoomed),
    (turnStart + Math.log(zoomed)) / 2,
  );

  /** How much larger the sky is drawn when the landmark leaves the stage for good. */
  function landmarkLeaves() {
    for (let step = 1000; step >= 0; step--) {
      const zoom = zoomed ** (step / 1000);
      const scale = startScale * zoom;
      const [x, y] = unturnedOffset(step / 1000, scale, 1);
      if (
        Math.abs(x + scale * toLandmark[0]) <= stage.width / 2 &&
        Math.abs(y + scale * toLandmark[1]) <= stage.height / 2
      )
        return zoom;
    }
    return 1;
  }

  return function at(trip: number): TripFrame {
    const zoom = zoomed ** trip;
    const scale = startScale * zoom;
    const turning = smoothstep(turnStart, turnEnd, Math.log(zoom));
    const turn = fullTurn * turning;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    // Any lean left once the turn starts goes with it, so the trip still
    // arrives centered on the photograph.
    const [x, y] = unturnedOffset(trip, scale, 1 - turning);
    const offset = [cos * x - sin * y, sin * x + cos * y];
    const photoSize = zoom / zoomed;
    const turned = turn + angle;
    const photoOnStage: Matrix = [
      photoSize * Math.cos(turned),
      photoSize * Math.sin(turned),
      -photoSize * Math.sin(turned),
      photoSize * Math.cos(turned),
      offset[0],
      offset[1],
    ];
    const [pa, pb, pc, pd, pe, pf] = photoOnStage;
    const halfWidth = (fromEarth * width) / 2;
    const halfHeight = (fromEarth * height) / 2;
    return {
      zoom,
      photoSize,
      scale,
      turn,
      onStage(x, y) {
        const dx = x - target[0];
        const dy = y - target[1];
        return [
          scale * (cos * dx - sin * dy) + offset[0],
          scale * (sin * dx + cos * dy) + offset[1],
        ];
      },
      photoOnStage,
      corners: [
        [-halfWidth, -halfHeight],
        [halfWidth, -halfHeight],
        [halfWidth, halfHeight],
        [-halfWidth, halfHeight],
      ].map(([x, y]): Point => [pa * x + pc * y + pe, pb * x + pd * y + pf]),
    };
  };
}
