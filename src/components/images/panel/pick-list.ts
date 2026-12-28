/** Goes between what's worth finding and what the reader can choose, for either of the viewer's views. */
import type { Group } from "../shared/group";
import type { ThingToFind } from "../shared/pick";

/** What the panel says about something worth finding, beside its usual description. */
export interface AboutPick extends Pick<
  ThingToFind,
  "name" | "why" | "paper" | "wikipedia"
> {
  /** Which it is, from 1, and of how many. */
  number: number;
  of: number;
}

/** `choicesOf` says what a pick is among what the reader can choose, the one to describe first. */
export const pickList = (
  picks: ThingToFind[],
  choicesOf: (pick: number) => number[],
) => ({
  count: picks.length,
  choicesOf,
  /** Everything worth finding, to ring together. */
  group: {
    objects: picks.flatMap((pick) => pick.objects),
    stars: picks.flatMap((pick) => pick.stars),
  } satisfies Group,

  /** Which pick a choice is part of, or -1. */
  pickOf: (choice: number) =>
    picks.findIndex((_, pick) => choicesOf(pick).includes(choice)),

  /** What the panel says about a pick, or nothing for a choice that isn't one. */
  about(pick: number): AboutPick | undefined {
    if (!picks[pick]) return undefined;
    const { name, why, paper, wikipedia } = picks[pick];
    return { number: pick + 1, of: picks.length, name, why, paper, wikipedia };
  },
});
