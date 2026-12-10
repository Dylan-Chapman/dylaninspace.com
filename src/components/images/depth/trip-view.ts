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
// hills are off the stage and ends at this much of the zoom, measured in how
// many times larger the sky is drawn, so it's over well before arriving.
const TURNED_BY = 0.8;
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
  const { photo, width, height, top, panel, fromEarth } = setting;
  const [a, b, , , e, f] = photo;
  const size = Math.hypot(a, b);
  const angle = Math.atan2(b, a);
  const target = [
    a * (width / 2) + photo[2] * (height / 2) + e,
    b * (width / 2) + photo[3] * (height / 2) + f,
  ];

  // At the start the first panel fills the stage's width or its height, with
  // its bottom edge at the stage's bottom; a stage too tall for the sky above
  // shows more ground below instead.
  const startScale = Math.min(
    stage.width / panel.width,
    stage.height / panel.height,
  );
  const halfTall = stage.height / 2 / startScale;
  const startMiddle = [
    panel.width / 2,
    Math.max(panel.height - halfTall, top + halfTall),
  ];
  const endScale = fromEarth / size;
  const zoomed = endScale / startScale;
  const startOffset = [
    startScale * (target[0] - startMiddle[0]),
    startScale * (target[1] - startMiddle[1]),
  ];

  // Turn the shortest way round.
  const fullTurn = -angle;
  const halfDiagonal = Math.hypot(stage.width, stage.height) / 2;
  const hillsBelow = panel.horizon - HILLS - target[1];
  const hillsGone = Math.min(
    (halfDiagonal + Math.hypot(...startOffset)) / (startScale * hillsBelow),
    zoomed,
  );
  const turnStart = Math.log(hillsGone);
  const turnEnd = Math.max(turnStart, TURNED_BY * Math.log(zoomed));

  return function at(trip: number): TripFrame {
    const zoom = zoomed ** trip;
    const scale = startScale * zoom;
    const turn =
      turnEnd > turnStart
        ? fullTurn * smoothstep(turnStart, turnEnd, Math.log(zoom))
        : fullTurn * Number(trip >= 1);
    const sliding = 1 - smoothstep(0, CENTERED_BY, trip);
    const offset = [startOffset[0] * sliding, startOffset[1] * sliding];
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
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
