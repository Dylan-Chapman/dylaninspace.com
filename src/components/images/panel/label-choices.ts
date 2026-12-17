/**
 * What's chosen about the viewer's labels: which galaxies behind are hidden
 * and which names go below their rings. In the dev server, the panel's
 * switches change them and save them to the entry's labels.json.
 */
import { LABEL_CHOICES_ROUTE, type LabelChoice } from "@/utils/label-choices";
import type { ObjectInView } from "@/utils/other-objects";

type Listener = (choice: LabelChoice, simbad: string, on: boolean) => void;
type Choices = ReturnType<typeof makeChoices>;

/** What can be chosen about, by its main name in SIMBAD, if it has one. */
interface Offered {
  simbad?: string;
  behind?: boolean;
}

// The photograph and the 3D view each read their own copy of the objects, so
// one record for each viewer keeps the choices the same in both.
const records = new WeakMap<HTMLDialogElement, Choices>();

/** The viewer's record of what's chosen about its labels, which both views share. */
export function labelChoices(dialog: HTMLDialogElement) {
  let choices = records.get(dialog);
  if (!choices) records.set(dialog, (choices = makeChoices(dialog)));
  return choices;
}

const SWITCH_TEXT: Record<LabelChoice, [off: string, on: string]> = {
  hidden: ["Doesn’t show", "Shows after all"],
  namesBelow: ["Name below", "Name above"],
};

function makeChoices(dialog: HTMLDialogElement) {
  const objects: ObjectInView[] = JSON.parse(dialog.dataset.objects ?? "[]");
  const chosen: Record<LabelChoice, Set<string>> = {
    hidden: new Set(
      objects.filter((object) => object.hidden).map((object) => object.simbad),
    ),
    namesBelow: new Set(JSON.parse(dialog.dataset.namesBelow ?? "[]")),
  };
  const folder = dialog.dataset.choicesFolder;
  const row = dialog.querySelector<HTMLElement>("[data-label-choices]");
  const listeners = new Set<Listener>();
  const offered: Record<LabelChoice, string | undefined> = {
    hidden: undefined,
    namesBelow: undefined,
  };

  const switchFor = (choice: LabelChoice) =>
    row?.querySelector<HTMLButtonElement>(`[data-label-choice="${choice}"]`);

  function showSwitches() {
    if (!row) return;
    for (const choice of Object.keys(offered) as LabelChoice[]) {
      const button = switchFor(choice)!;
      const simbad = offered[choice];
      button.hidden = !simbad;
      if (simbad)
        button.textContent = SWITCH_TEXT[choice][+chosen[choice].has(simbad)];
    }
    row.hidden = !offered.hidden && !offered.namesBelow;
  }

  async function toggle(choice: LabelChoice) {
    const simbad = offered[choice];
    if (!simbad || !folder) return;
    const on = !chosen[choice].has(simbad);
    const response = await fetch(LABEL_CHOICES_ROUTE, {
      method: "POST",
      body: JSON.stringify({ folder, choice, simbad, on }),
    });
    if (!response.ok) return;
    if (on) chosen[choice].add(simbad);
    else chosen[choice].delete(simbad);
    for (const listener of listeners) listener(choice, simbad, on);
    showSwitches();
  }

  for (const choice of Object.keys(offered) as LabelChoice[])
    switchFor(choice)?.addEventListener("click", () => toggle(choice));

  return {
    isHidden: (simbad: string) => chosen.hidden.has(simbad),
    isNameBelow: (simbad?: string) =>
      simbad !== undefined && chosen.namesBelow.has(simbad),

    /**
     * Offers the switches for what's chosen in the viewer, or takes them
     * away: hiding for a galaxy behind, and which side of its ring its name
     * goes on, only on the photograph, since the 3D view can turn it.
     */
    offer(what: Offered | undefined, { onPhotograph = false } = {}) {
      if (!folder) return;
      offered.hidden = what?.behind ? what.simbad : undefined;
      offered.namesBelow = onPhotograph ? what?.simbad : undefined;
      showSwitches();
    },

    /** Calls `listener` each time a choice is made or taken back, until `signal` aborts. */
    listen(listener: Listener, signal?: AbortSignal) {
      listeners.add(listener);
      signal?.addEventListener("abort", () => listeners.delete(listener));
    },
  };
}
