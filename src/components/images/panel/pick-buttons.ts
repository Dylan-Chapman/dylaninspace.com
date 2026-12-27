/** The panel's buttons that go through what's worth finding, while one of the viewer's views does. */

export function pickButtons(
  dialog: Element,
  {
    onPick,
    onPoint,
    onStep,
    onSeeAll,
  }: {
    /** Called with a pick, by its place in the list. */
    onPick: (pick: number) => void;
    /** Called with the pick pointed at in the list, or -1. */
    onPoint: (pick: number) => void;
    onStep: (step: 1 | -1) => void;
    onSeeAll: () => void;
  },
  signal: AbortSignal,
) {
  dialog.querySelectorAll("[data-pick]").forEach((button, pick) => {
    button.addEventListener("click", () => onPick(pick), { signal });
    for (const event of ["pointerenter", "focus"])
      button.addEventListener(event, () => onPoint(pick), { signal });
    for (const event of ["pointerleave", "blur"])
      button.addEventListener(event, () => onPoint(-1), { signal });
  });
  for (const button of dialog.querySelectorAll<HTMLElement>("[data-pick-step]"))
    button.addEventListener(
      "click",
      () => {
        if (button.ariaDisabled !== "true")
          onStep(button.dataset.pickStep === "1" ? 1 : -1);
      },
      { signal },
    );
  dialog
    .querySelector("[data-picks-all]")
    ?.addEventListener("click", onSeeAll, { signal });
}
