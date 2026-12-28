/** Keeps the moments marked so far, through a reload and until the entry has them. */
import type { devCard } from "@/components/common/viewer/dev/dev-card";
import { withUnsaved, type PickedMoment } from "./picked-moments";

/** `saved` is the entry's own moments, as JSON. */
export function markedMoments(card: ReturnType<typeof devCard>, saved: string) {
  let moments = drafted();

  function drafted(): PickedMoment[] {
    const entry = JSON.parse(saved);
    const draft = card.recall("moments");
    const draftedFrom = card.recall("entry");
    if (!draft || !draftedFrom) return entry;
    if (draftedFrom === saved) return JSON.parse(draft);
    return withUnsaved(entry, {
      marked: JSON.parse(draft),
      before: JSON.parse(draftedFrom),
    });
  }

  return {
    inOrder: () => moments.toSorted((a, b) => a.at - b.at),
    add(moment: PickedMoment) {
      moments.push(moment);
    },
    remove(moment: PickedMoment) {
      moments = moments.filter((other) => other !== moment);
    },
    /** Goes back to the entry's own moments. */
    reset() {
      moments = JSON.parse(saved);
    },
    remember() {
      card.remember("entry", saved);
      card.remember("moments", JSON.stringify(moments));
    },
  };
}
