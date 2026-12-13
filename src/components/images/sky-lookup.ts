/**
 * In the dev server, Alt-clicking the photograph in either of the viewer's
 * views says where that spot is on the sky, with a link to what SIMBAD lists
 * around it, for checking a smudge the labels leave out.
 */
import { simbadAroundHref } from "@/utils/archive-hosts";
import {
  formatDeclination,
  formatRightAscension,
} from "@/utils/sky/sky-position";
import { pixelToSky, type PlateSolve } from "@/utils/stars";
import { pointOn } from "./point-on";

// About the error of picking out a smudge a few pixels across by eye.
const SEARCH_ARCSECONDS = 30;
const MODIFIER_KEYS = ["Alt", "Control", "Shift", "Meta"];

/**
 * Looks up spots on the photograph in `stage`, whose note it shows them in.
 * `photoPixelAt` says which of the photograph's pixels a point of the stage
 * shows, in pixels from the stage's top left corner.
 */
export function skyLookup(
  stage: HTMLElement,
  photoPixelAt: (point: { x: number; y: number }) => number[],
  signal?: AbortSignal,
) {
  const note = stage.querySelector<HTMLElement>("[data-sky-lookup]");
  const solveText = stage.closest("dialog")?.dataset.lookupSolve;
  const solve: PlateSolve | undefined = solveText && JSON.parse(solveText);
  // The note stays where it was put, so it goes away once the photograph
  // moves, or anything else is pressed. Pressing its link is left alone, and
  // so is Alt, which keeps sending key presses while it's held.
  const putAway = () => note && (note.hidden = true);
  stage.addEventListener("pointerdown", putAway, { signal });
  stage.addEventListener("wheel", putAway, { passive: true, signal });
  stage
    .closest("dialog")
    ?.addEventListener(
      "keydown",
      (event) => MODIFIER_KEYS.includes(event.key) || putAway(),
      { signal },
    );
  note?.addEventListener("pointerdown", (event) => event.stopPropagation(), {
    signal,
  });

  return {
    /** Looks up the spot an Alt-click points at, and says whether it did. */
    tap(event: PointerEvent) {
      if (!note || !solve || !event.altKey) return false;
      const point = pointOn(stage, event);
      const [x, y] = photoPixelAt(point);
      const [ra, dec] = pixelToSky(solve, x, y);
      note.querySelector("[data-sky-lookup-position]")!.textContent =
        `RA ${formatRightAscension(ra)}, Dec ${formatDeclination(dec)}`;
      note
        .querySelector("[data-sky-lookup-link]")!
        .setAttribute("href", simbadAroundHref(ra, dec, SEARCH_ARCSECONDS));
      note.hidden = false;
      // Under the spot, kept inside the stage.
      const room = (size: number, whole: number, at: number) =>
        Math.max(0, Math.min(whole - size, at));
      note.style.left = `${room(note.offsetWidth, stage.clientWidth, point.x - note.offsetWidth / 2)}px`;
      note.style.top = `${room(note.offsetHeight, stage.clientHeight, point.y + 12)}px`;
      return true;
    },
  };
}
