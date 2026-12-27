/** What's worth finding in the photograph: which stars and objects each pick is, and the buttons that go through them. */
import type { ObjectInView } from "@/utils/other-objects";
import type { Group } from "../shared/group";
import type { ThingToFind } from "../shared/pick";
import type { photoStars } from "./photo-stars";

export function photoPicks(
  dialog: HTMLDialogElement,
  objects: ObjectInView[],
  stars: ReturnType<typeof photoStars>,
  ofStar: (star: number) => number,
  {
    onPick,
    onPoint,
    onStep,
    onSeeAll,
  }: {
    onPick: (pick: number) => void;
    /** Called with the pick pointed at in the list, or -1. */
    onPoint: (pick: number) => void;
    onStep: (step: 1 | -1) => void;
    onSeeAll: () => void;
  },
) {
  const picks: ThingToFind[] = JSON.parse(dialog.dataset.picks ?? "[]");
  const objectsOf = (pick: ThingToFind) =>
    pick.objects.map((simbad) =>
      objects.findIndex((object) => object.simbad === simbad),
    );
  // Objects are known at once, so an address that chooses one can say why it's
  // worth finding without waiting for the stars.
  let choices = picks.map(objectsOf);

  dialog
    .querySelectorAll<HTMLElement>("[data-pick]")
    .forEach((button, pick) => {
      button.addEventListener("click", () => onPick(pick));
      for (const event of ["pointerenter", "focus"])
        button.addEventListener(event, () => onPoint(pick));
      for (const event of ["pointerleave", "blur"])
        button.addEventListener(event, () => onPoint(-1));
    });
  for (const button of dialog.querySelectorAll<HTMLElement>("[data-pick-step]"))
    button.addEventListener("click", () => {
      if (button.ariaDisabled !== "true")
        onStep(button.dataset.pickStep === "1" ? 1 : -1);
    });
  dialog.querySelector("[data-picks-all]")?.addEventListener("click", onSeeAll);

  return {
    count: picks.length,
    /** Everything worth finding, to ring together. */
    group: {
      objects: picks.flatMap((pick) => pick.objects),
      stars: picks.flatMap((pick) => pick.stars),
    } satisfies Group,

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

    /** What a pick is among what the reader can choose, the one to describe first. */
    choicesOf: (pick: number) => choices[pick] ?? [],

    /** Which pick a choice is part of, or -1. */
    pickOf: (choice: number) =>
      choices.findIndex((pick) => pick.includes(choice)),

    /** What the panel says about a pick, or nothing for a choice that isn't one. */
    about(pick: number) {
      return picks[pick]
        ? {
            number: pick + 1,
            of: picks.length,
            why: picks[pick].why,
            paper: picks[pick].paper,
          }
        : undefined;
    },
  };
}
