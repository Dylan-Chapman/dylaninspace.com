/** Works out what the reader travels toward: what's under the pointer, or with the keys and the slider, which have none, the chosen object. */
import type { Heading } from "./gestures";
import type { Motion } from "./motion";

export type Steering = ReturnType<typeof createSteering>;

export function createSteering(
  motion: Motion,
  /** The middle of the chosen object, in the photograph's pixels, or else of the one a trip goes to, if there is either. */
  target: () => { x: number; y: number } | undefined,
) {
  let heading: Heading | undefined;
  // Whether the reader has moved the view sideways themselves, or toward
  // something under the pointer, since leaving Earth or choosing an object.
  let steered = false;
  // Whether the mouse says where the reader would go, rather than the object
  // they've chosen since they last moved it.
  let byMouse = true;

  const headingFor = () => (steered ? undefined : target());

  // Heads for `along` without a pointer, and says what for.
  function headTo(along: number) {
    const forward = along >= motion.wanted.along;
    heading = { forward };
    byMouse = false;
    return forward ? headingFor() : undefined;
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
      steered = true;
      byMouse = true;
    },
    mouseMoved() {
      byMouse = true;
    },
    /** Heads for an object the reader has just chosen. */
    objectChosen() {
      steered = false;
      byMouse = false;
    },
    /** Lets the mouse say where the reader would go again, once no object is chosen. */
    noObjectChosen() {
      byMouse = true;
    },
    /** Starts over, as when a link moves the reader. */
    reset() {
      heading = undefined;
      steered = false;
    },
    /** Lets the keys head for the target again, as at Earth, where the view is always the whole photograph. */
    straighten() {
      steered = false;
    },
  };
}
