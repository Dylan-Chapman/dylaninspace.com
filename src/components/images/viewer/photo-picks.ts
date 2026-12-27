/** What's worth finding in the photograph, and which stars and objects each pick is. */
import type { ObjectInView } from "@/utils/other-objects";
import type { ThingToFind } from "../shared/pick";
import { pickList } from "../shared/pick-list";
import type { photoStars } from "./photo-stars";

export function photoPicks(
  dialog: HTMLDialogElement,
  objects: ObjectInView[],
  stars: ReturnType<typeof photoStars>,
  ofStar: (star: number) => number,
) {
  const picks: ThingToFind[] = JSON.parse(dialog.dataset.picks ?? "[]");
  const objectsOf = (pick: ThingToFind) =>
    pick.objects.map((simbad) =>
      objects.findIndex((object) => object.simbad === simbad),
    );
  // Objects are known at once, so an address that chooses one can say why it's
  // worth finding without waiting for the stars.
  let choices = picks.map(objectsOf);

  return {
    ...pickList(picks, (pick) => choices[pick] ?? []),

    /** Finds each pick among what the reader can choose, once the image's stars have loaded. */
    async find() {
      choices = await Promise.all(
        picks.map(async (pick) => [
          ...objectsOf(pick),
          ...((await stars?.find(pick.stars)) ?? [])
            .filter((star) => star >= 0)
            .map(ofStar),
        ]),
      );
    },
  };
}
