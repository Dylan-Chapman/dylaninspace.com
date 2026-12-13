/** In the dev server, the panel's button that hides a galaxy behind the photographed object, or shows it again. */
import { HIDING_ROUTE } from "@/utils/galaxies-behind";
import type { ObjectInView } from "@/utils/other-objects";

export function hidingGalaxies(
  dialog: HTMLDialogElement,
  /** Called once a galaxy's been saved as hidden or shown. */
  onHidden: (object: number, hidden: boolean) => void,
) {
  const button = dialog.querySelector<HTMLButtonElement>(
    "[data-hiding-toggle]",
  );
  const folder = dialog.dataset.hidingFolder;
  let shown: { object: number; galaxy: ObjectInView } | undefined;

  const label = () => {
    if (button && shown)
      button.textContent = shown.galaxy.hidden
        ? "Shows after all"
        : "Doesn’t show";
  };

  button?.addEventListener("click", async () => {
    if (!shown || !folder) return;
    const { object, galaxy } = shown;
    const hidden = !galaxy.hidden;
    const response = await fetch(HIDING_ROUTE, {
      method: "POST",
      body: JSON.stringify({ folder, simbad: galaxy.simbad, hidden }),
    });
    if (!response.ok) return;
    galaxy.hidden = hidden;
    onHidden(object, hidden);
    label();
  });

  return {
    /** Offers the button for a chosen galaxy behind, or takes it away. */
    show(object: number, chosen: ObjectInView | undefined) {
      if (!button || !folder) return;
      shown = chosen?.behind ? { object, galaxy: chosen } : undefined;
      button.hidden = !shown;
      label();
    },
  };
}
