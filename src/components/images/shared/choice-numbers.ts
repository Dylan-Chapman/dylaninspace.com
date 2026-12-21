/** Numbers what the reader can choose the same way in both of the viewer's views. */

/**
 * A choice is an object, by its place in the list of objects, or after them
 * a star, numbered on from the number of objects; -1 is nothing.
 */
export const choiceNumbers = (objectCount: number) => ({
  ofStar: (star: number) => (star < 0 ? -1 : objectCount + star),
  objectOf: (choice: number) =>
    choice >= 0 && choice < objectCount ? choice : -1,
  starOf: (choice: number) =>
    choice >= objectCount ? choice - objectCount : -1,
});
