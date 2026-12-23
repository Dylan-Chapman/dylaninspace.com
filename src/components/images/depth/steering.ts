/** Works out what the reader travels toward: what's under the pointer, or with the keys and the slider, which have none, the chosen object. */
import type { Heading } from "./gestures";
import type { Motion } from "./motion";

interface Point {
  x: number;
  y: number;
}

export type Steering = ReturnType<typeof createSteering>;

export function createSteering(
  motion: Motion,
  {
    targets,
    targetAt,
  }: {
    /** The middles of the chosen object, in the photograph's pixels, or else of the ones a trip goes to, if there are any. */
    targets: () => Point[];
    /** The one of those at a point of the stage, if any. */
    targetAt: (at: Point) => Point | undefined;
  },
) {
  let heading: Heading | undefined;
  // Whether the reader has moved the view sideways themselves, or toward
  // something else under the pointer, since leaving Earth or choosing an object.
  let steered = false;
  // Which of the targets the reader last traveled toward.
  let aimed: Point | undefined;
  // Whether the mouse says where the reader would go, rather than the object
  // they've chosen since they last moved it.
  let byMouse = true;

  function headingFor() {
    if (steered) return undefined;
    const now = targets();
    return now.find((target) => target === aimed) ?? now[0];
  }

  // Heads for `along` without a pointer, and says what for.
  function headTo(along: number) {
    const forward = along >= motion.wanted.along;
    heading = { forward };
    byMouse = false;
    return forward ? headingFor() : undefined;
  }

  function straighten() {
    steered = false;
    aimed = undefined;
  }

  return {
    /** Which way the reader last traveled, or nothing once they've moved the view another way. */
    get heading() {
      return heading;
    },
    get byMouse() {
      return byMouse;
    },
    /** What traveling forward without a pointer heads for, if not the middle of the view. */
    headingFor,
    /** Travels a step with a key. */
    stepTo(along: number) {
      motion.travelTo(along, { toward: headTo(along) });
    },
    /** Glides to a point along the way, with a key or the slider. */
    glideTo(along: number) {
      motion.glideTo(along, headTo(along));
    },
    /** Follows the reader as they scroll or pinch toward a point, or without one, move the view sideways. */
    steer(toward?: Heading) {
      heading = toward;
      aimed = toward?.at && targetAt(toward.at);
      steered = !aimed;
      byMouse = true;
    },
    mouseMoved() {
      byMouse = true;
    },
    /** Heads for an object the reader has just chosen. */
    objectChosen() {
      straighten();
      byMouse = false;
    },
    /** The point of the stage the reader last traveled toward, for the next view to carry on with. */
    get aim() {
      return heading?.forward ? heading.at : undefined;
    },
    /** Heads for what the reader aimed at in the last view, which shows the same picture. */
    carryOn(aim: Point | undefined) {
      aimed = aim && targetAt(aim);
    },
    /** Lets the mouse say where the reader would go again, once no object is chosen. */
    noObjectChosen() {
      byMouse = true;
    },
    /** Starts over, as when a link moves the reader. */
    reset() {
      heading = undefined;
      straighten();
    },
    /** Lets the keys head for the target again, as at Earth, where the view is always the whole photograph. */
    straighten,
  };
}
