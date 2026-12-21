/**
 * Stars and the other objects the entry lists as one list of things the
 * reader can choose, so the stage's gestures and keys treat them alike.
 */
import { choiceNumbers } from "../shared/choice-numbers";
import type { ObjectFinder } from "./find-object";
import type { StarFinder } from "./find-star";

export type Choices = ReturnType<typeof choicesOf>;

export function choicesOf(stars: StarFinder, objects: ObjectFinder) {
  const { ofStar, objectOf, starOf } = choiceNumbers(objects.count);

  // The next object on the stage after `from`, or before it with `step` -1.
  const nextObject = (from: number, step: 1 | -1) => {
    for (
      let object = from + step;
      object >= 0 && object < objects.count;
      object += step
    )
      if (objects.onStage(object)) return object;
    return -1;
  };

  return {
    ofStar,
    objectOf,
    starOf,

    /**
     * What's at a point of the stage, in pixels from its middle, within
     * `reach` pixels: a star's light before the object around it.
     */
    at(point: number[], reach: number) {
      const star = stars.at(point, reach);
      return star >= 0 ? ofStar(star) : objects.at(point, reach);
    },

    /**
     * The next choice on the stage after `from`: the objects in the entry's
     * order, then the stars from the brightest. With `step` -1 it goes the
     * other way. Past the last one it's -1, so the next step starts again.
     */
    next(from: number, step: 1 | -1) {
      const star = starOf(from);
      if (step > 0) {
        const object = star < 0 ? nextObject(from, 1) : -1;
        return object >= 0 ? object : ofStar(stars.next(star, 1));
      }
      const before = objectOf(from) < 0 ? stars.next(star, -1) : -1;
      return before >= 0
        ? ofStar(before)
        : nextObject(objectOf(from) < 0 ? objects.count : from, -1);
    },
  };
}
