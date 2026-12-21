/** Finds the star or object whose name is under the pointer, the same way in both of the viewer's views. */

/** A name on the stage, and the choice it names. */
export type NamedChoice = readonly [
  choice: number,
  label: HTMLElement | undefined,
];

/**
 * The first choice whose name shows at a point of the window, or -1. Names
 * lie over the stage without catching the pointer, so each view asks here
 * before looking for the stars and rings under it: a name chooses what it
 * names, even over another star.
 */
export function choiceNamedAt(names: NamedChoice[], x: number, y: number) {
  const found = names.find(([, label]) => {
    const name = label?.querySelector("[data-object-name]");
    if (!name) return false;
    const { left, right, top, bottom } = name.getBoundingClientRect();
    return (
      x >= left &&
      x <= right &&
      y >= top &&
      y <= bottom &&
      name.checkVisibility({ visibilityProperty: true })
    );
  });
  return found?.[0] ?? -1;
}
