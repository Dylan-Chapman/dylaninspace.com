/** Where the reader goes on from when the photograph is set at another distance. */
import type { View } from "../shared/view";
import type { Moment } from "./motion";

/** What stays the same as the photograph moves: how large it looks, or how far from Earth the reader is. */
export type Keeping = "size" | "distance";

const stoppedAt = (
  { shown, wanted, keeping, pause }: Moment,
  share: number,
): Moment => ({
  shown: { ...shown, share },
  wanted: { ...wanted, share },
  keeping,
  pause,
});

/**
 * How the reader goes on moving in the new view, or nothing when it opens at
 * a place of its own. Without `keeping`, a view with no place is at Earth, so
 * they head back there from where they were.
 */
export function goingOnFrom(
  { moment, lightYears }: { moment: Moment; lightYears: number },
  {
    keeping,
    view,
    nebula,
    closest,
  }: {
    keeping?: Keeping;
    view?: View;
    /** How far away the photograph is now, and how close the reader can come to it, both in light-years from Earth. */
    nebula: number;
    closest: number;
  },
): Moment | undefined {
  // Past what they're now headed to, they move back instead.
  if (keeping === "distance" && lightYears <= closest)
    return stoppedAt(moment, lightYears / nebula);
  if (keeping) return moment;
  if (view?.place || view?.sky !== undefined) return undefined;
  // Whatever the new view has chosen is kept on the stage.
  return { ...stoppedAt(moment, 0), shown: moment.shown, keeping: true };
}
