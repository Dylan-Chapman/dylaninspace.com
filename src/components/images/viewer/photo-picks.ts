/** Finds which stars and objects each thing worth finding in the photograph is. */
import type { ObjectInView } from "@/utils/other-objects";
import type { ThingToFind } from "../shared/pick";
import type { photoStars } from "./photo-stars";

export function photoPicks(
  dialog: HTMLDialogElement,
  objects: ObjectInView[],
  stars: ReturnType<typeof photoStars>,
  ofStar: (star: number) => number,
) {
  const listed: ThingToFind[] = JSON.parse(dialog.dataset.picks ?? "[]");
  const objectsOf = (pick: ThingToFind) =>
    pick.objects.map((simbad) =>
      objects.findIndex((object) => object.simbad === simbad),
    );
  // Objects are known at once, so an address that chooses one can say why it's
  // worth finding without waiting for the stars.
  const found = new Map(listed.map((pick) => [pick, objectsOf(pick)]));

  return {
    listed,
    choicesIn: (pick: ThingToFind) => found.get(pick) ?? [],

    /** Finds each pick among what the reader can choose, once the image's stars have loaded. */
    async find() {
      await Promise.all(
        listed.map(async (pick) => {
          const inData = (await stars?.find(pick.stars)) ?? [];
          const choices = inData.filter((star) => star >= 0).map(ofStar);
          found.set(pick, [...objectsOf(pick), ...choices]);
        }),
      );
    },
  };
}
