/** Works out what each frame of the 3D view shows, moving there from what the last view showed when the photograph is set at another distance. */
import { arrivalFrom, samePicture, type Shot } from "./arrival";
import { smoothstep } from "../shared/eased";
import { fadedToward } from "./fade";
import type { Destination } from "./object-trip";
import type { Projection, Spot } from "./projection";

// The rest of the photograph has dimmed this share of the way to the object the
// reader is headed to, a few turns of the wheel from Earth.
const DIMMED_BY = 0.025;

export function viewShots(
  last: Shot | undefined,
  {
    projection,
    typicalStarDistance,
    headed,
    onArriving,
  }: {
    projection: Projection;
    typicalStarDistance: number;
    /** The outline of the object the reader is headed to, which the rest of the photograph dims around. */
    headed: Destination["outline"];
    /** Called with each frame of the move, with how much of it is left, from 1 to 0. */
    onArriving: (left: number) => void;
  },
) {
  const { nebula } = projection;
  let arrival = last && arrivalFrom(last);
  // How far the photograph's own stars have faded to the drawn ones. It
  // follows the reader's distance over time rather than at once.
  let shownFade = last?.fade;

  // What the view shows at a spot, before any move from another distance.
  function shotAt(spot: Spot, fade: number): Shot {
    const { eye, aim } = projection.camera(spot);
    return {
      eye,
      toward: [0, 1].map((axis) => (aim[axis] - eye[axis]) / (nebula - eye[2])),
      photo: {
        x: spot.x,
        y: spot.y,
        scale: projection.photoPixelsPerPixel(spot.along),
      },
      fade,
      headed: headed && {
        outline: headed,
        dim: smoothstep(0, DIMMED_BY, eye[2] / nebula),
      },
    };
  }

  const wantedFadeAt = ({ along }: Spot) =>
    projection.starsDrawn(along, typicalStarDistance);

  return {
    /** Whether the photograph moves or changes size on the way from the last view to `spot`. */
    movesPhotographTo: (spot: Spot) =>
      last !== undefined && !samePicture(last, shotAt(spot, last.fade)),

    /**
     * The shot from `spot`, `elapsed` milliseconds after the last one, and
     * whether it has further to change on its own.
     */
    next(spot: Spot, elapsed: number): { shot: Shot; changing: boolean } {
      const wantedFade = wantedFadeAt(spot);
      const moving = arrival?.next(shotAt(spot, wantedFade), elapsed);
      if (arrival) onArriving(moving ? arrival.left : 0);
      if (!moving) arrival = undefined;
      const toward = moving?.fade ?? wantedFade;
      shownFade = fadedToward(shownFade ?? toward, toward, elapsed);
      return {
        shot: { ...(moving ?? shotAt(spot, shownFade)), fade: shownFade },
        changing: moving !== undefined || shownFade !== wantedFade,
      };
    },
  };
}
