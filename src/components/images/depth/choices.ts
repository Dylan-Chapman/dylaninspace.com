/**
 * Stars and the other objects the entry lists as one list of things the
 * reader can choose, so the stage's gestures and keys treat them alike.
 */
import type { ObjectFinder } from "./find-object";
import type { StarFinder } from "./find-star";

// A choice is a star, by its place in the list of stars, or after them an
// object, numbered on from the number of stars; -1 is nothing.
export type Choices = ReturnType<typeof choicesOf>;

export function choicesOf(
  stars: StarFinder,
  starCount: number,
  objects: ObjectFinder,
) {
  const ofObject = (object: number) => (object < 0 ? -1 : starCount + object);
  const objectOf = (choice: number) =>
    choice >= starCount ? choice - starCount : -1;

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
    ofObject,
    objectOf,
    isStar: (choice: number) => choice >= 0 && choice < starCount,

    /**
     * What's at a point of the stage, in pixels from its middle, within
     * `reach` pixels: a star's light before the object around it.
     */
    at(point: number[], reach: number) {
      const star = stars.at(point, reach);
      return star >= 0 ? star : ofObject(objects.at(point, reach));
    },

    /**
     * The next choice on the stage after `from`: the objects in the entry's
     * order, then the stars from the brightest. With `step` -1 it goes the
     * other way. Past the last one it's -1, so the next step starts again.
     */
    next(from: number, step: 1 | -1) {
      const object = objectOf(from);
      if (step > 0) {
        if (from >= 0 && object < 0) return stars.next(from, 1);
        const after = nextObject(from < 0 ? -1 : object, 1);
        return after >= 0 ? ofObject(after) : stars.next(-1, 1);
      }
      if (object >= 0) return ofObject(nextObject(object, -1));
      const star = stars.next(from, -1);
      return star >= 0 ? star : ofObject(nextObject(objects.count, -1));
    },
  };
}
