/** Scrolls a row sideways with an ordinary mouse wheel, which only scrolls up and down on its own. */
import { wheelPixels } from "../shared/wheel-pixels";

/** Scrolls the box around `row` while the pointer is over the row. */
export function scrollWithWheel(row: HTMLElement) {
  const box = row.parentElement!;
  row.addEventListener(
    "wheel",
    (event) => {
      const down = wheelPixels(event, box.clientWidth);
      const { deltaX, deltaY, ctrlKey } = event;
      const sideways = Math.abs(deltaX) >= Math.abs(deltaY);
      const fits = box.scrollWidth <= box.clientWidth;
      if (ctrlKey || sideways || fits) return;
      event.preventDefault();
      box.scrollBy({ left: down, behavior: "instant" });
    },
    { passive: false },
  );
}
