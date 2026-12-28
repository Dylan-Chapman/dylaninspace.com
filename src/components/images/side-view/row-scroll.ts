/** Scrolls a row sideways with an ordinary mouse wheel, which only scrolls up and down on its own. */

// About one line of text, for a wheel that counts in lines.
const PIXELS_PER_LINE = 16;

/** Scrolls the box around `row` while the pointer is over the row. */
export function scrollWithWheel(row: HTMLElement) {
  const box = row.parentElement!;
  row.addEventListener(
    "wheel",
    (event) => {
      const unit = [1, PIXELS_PER_LINE, box.clientWidth][event.deltaMode];
      const { deltaX, deltaY, ctrlKey } = event;
      const sideways = Math.abs(deltaX) >= Math.abs(deltaY);
      const fits = box.scrollWidth <= box.clientWidth;
      if (ctrlKey || sideways || fits) return;
      event.preventDefault();
      box.scrollBy({ left: deltaY * unit, behavior: "instant" });
    },
    { passive: false },
  );
}
