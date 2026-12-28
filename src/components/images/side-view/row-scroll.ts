/** Scrolls a row sideways with an ordinary mouse wheel, which only scrolls up and down on its own. */

/** Scrolls the box around `row` while the pointer is over the row. */
export function scrollWithWheel(row: HTMLElement) {
  const box = row.parentElement!;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  // Where the box is gliding to, so quick turns of the wheel add up.
  let goal: number | undefined;
  box.addEventListener("scrollend", () => (goal = undefined));
  row.addEventListener(
    "wheel",
    (event) => {
      const { deltaX, deltaY, ctrlKey } = event;
      const end = box.scrollWidth - box.clientWidth;
      const sideways = Math.abs(deltaX) >= Math.abs(deltaY);
      if (ctrlKey || sideways || end <= 0) return;
      event.preventDefault();
      goal = Math.min(Math.max((goal ?? box.scrollLeft) + deltaY, 0), end);
      box.scrollTo({
        left: goal,
        behavior: reducedMotion.matches ? "instant" : "smooth",
      });
    },
    { passive: false },
  );
}
