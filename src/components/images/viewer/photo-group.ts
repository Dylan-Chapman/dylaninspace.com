/** What a link from an image's text shows together on the viewer's photograph: its objects, and its stars once they're found. */
import type { ObjectInView } from "@/utils/other-objects";
import { objectsIn, type Group } from "../shared/group";
import type { photoStars } from "./photo-stars";

export function photoGroup(
  objects: ObjectInView[],
  {
    marksOf,
    stars,
    onStarsFound,
  }: {
    /** An object's ring and name, which show while it's in the group. */
    marksOf: (object: number) => Element[];
    stars: ReturnType<typeof photoStars>;
    /** Called when the group's stars have been found, so they can be marked. */
    onStarsFound: () => void;
  },
) {
  let group: Group | undefined;
  let groupObjects: number[] = [];
  let starsIn: number[] = [];
  // Counts the groups shown, so stars found for one that has since been
  // replaced are dropped.
  let shown = 0;

  return {
    get group() {
      return group;
    },
    /** The objects in the group, in the entry's order, then the galaxies behind. */
    get objects() {
      return groupObjects;
    },
    /** The group's stars that have been found. */
    get stars() {
      return starsIn;
    },

    /** Shows a group, or with none lets go of it. Its stars are found once the image's stars have loaded. */
    async show(next: Group | undefined) {
      const showing = ++shown;
      group = next;
      groupObjects = objectsIn(group, objects);
      objects.forEach((_, object) =>
        marksOf(object).forEach((element) =>
          element.toggleAttribute(
            "data-grouped",
            groupObjects.includes(object),
          ),
        ),
      );
      starsIn = [];
      const points = group?.stars ?? [];
      if (!stars || points.length === 0) return;
      const found = await stars.find(points);
      if (showing !== shown) return;
      starsIn = found.filter((star) => star >= 0);
      onStarsFound();
    },
  };
}
