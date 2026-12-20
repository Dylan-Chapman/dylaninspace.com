/** Fades the side view's names in and out as they appear, move or are left out while it turns, so they don't pop. */
import type { NameSide } from "@/utils/object-labels";

const FADE_MS = 180;

/**
 * Fades the names in `front`, which is drawn again from scratch each time the
 * drawing turns. A name that moves fades out where it was and in where it
 * goes, and one that's left out fades out where it was last drawn.
 */
export function nameFades(front: Element) {
  let drawn: { place?: string; markup?: string }[] | undefined;
  const arriving = new Map<number, number>();
  let leaving: { markup: string; since: number }[] = [];

  /** Fades the names just drawn at `places`, and says whether any are still fading. */
  return function fade(places: (NameSide | undefined)[]) {
    const now = performance.now();
    const group = front.querySelector("[data-names]");
    const names = [...front.querySelectorAll<SVGElement>("[data-name]")];
    const nameAt = (i: number) =>
      names.find((name) => name.dataset.name === String(i));
    const next = places.map((place, i) => ({
      place: place && `${place.side} ${place.align}`,
      markup: nameAt(i)?.outerHTML,
    }));
    next.forEach(({ place }, i) => {
      const was = drawn?.[i];
      if (!drawn || place === was?.place) return;
      if (was?.markup) leaving.push({ markup: was.markup, since: now });
      if (place) arriving.set(i, now);
      else arriving.delete(i);
    });
    drawn = next;

    const shown = (since: number) => Math.min((now - since) / FADE_MS, 1);
    arriving.forEach((since, i) => {
      if (shown(since) === 1) arriving.delete(i);
      else nameAt(i)?.setAttribute("opacity", String(shown(since)));
    });
    leaving = leaving.filter(({ since }) => shown(since) < 1);
    for (const { markup, since } of leaving) {
      group?.insertAdjacentHTML("afterbegin", markup);
      group?.firstElementChild?.setAttribute(
        "opacity",
        String(1 - shown(since)),
      );
    }
    return arriving.size > 0 || leaving.length > 0;
  };
}
