/**
 * In the dev server, the panel's button that hides a galaxy behind the
 * photographed object, or shows it again, and which galaxies are hidden.
 */
import { HIDING_ROUTE } from "@/utils/galaxies-behind";
import type { ObjectInView } from "@/utils/other-objects";

type Listener = (simbad: string, hidden: boolean) => void;
type Hiding = ReturnType<typeof makeHiding>;

// The photograph and the 3D view each read their own copy of the objects, so
// one record for each viewer keeps what's hidden the same in both.
const hidings = new WeakMap<HTMLDialogElement, Hiding>();

/** The viewer's record of hidden galaxies, which both views share. */
export function hidingGalaxies(dialog: HTMLDialogElement) {
  let hiding = hidings.get(dialog);
  if (!hiding) hidings.set(dialog, (hiding = makeHiding(dialog)));
  return hiding;
}

function makeHiding(dialog: HTMLDialogElement) {
  const button = dialog.querySelector<HTMLButtonElement>(
    "[data-hiding-toggle]",
  );
  const folder = dialog.dataset.hidingFolder;
  const objects: ObjectInView[] = JSON.parse(dialog.dataset.objects ?? "[]");
  const hidden = new Set(
    objects.filter((object) => object.hidden).map((object) => object.simbad),
  );
  const listeners = new Set<Listener>();
  let offered: string | undefined;

  const label = () => {
    if (button && offered)
      button.textContent = hidden.has(offered)
        ? "Shows after all"
        : "Doesn’t show";
  };

  button?.addEventListener("click", async () => {
    if (!offered || !folder) return;
    const simbad = offered;
    const hide = !hidden.has(simbad);
    const response = await fetch(HIDING_ROUTE, {
      method: "POST",
      body: JSON.stringify({ folder, simbad, hidden: hide }),
    });
    if (!response.ok) return;
    if (hide) hidden.add(simbad);
    else hidden.delete(simbad);
    for (const listener of listeners) listener(simbad, hide);
    label();
  });

  return {
    isHidden: (simbad: string) => hidden.has(simbad),

    /** Offers the button for a chosen galaxy behind, or takes it away. */
    offer(chosen: ObjectInView | undefined) {
      if (!button || !folder) return;
      offered = chosen?.behind ? chosen.simbad : undefined;
      button.hidden = !offered;
      label();
    },

    /** Calls `listener` each time a galaxy is hidden or shown again, until `signal` aborts. */
    listen(listener: Listener, signal?: AbortSignal) {
      listeners.add(listener);
      signal?.addEventListener("abort", () => listeners.delete(listener));
    },
  };
}
