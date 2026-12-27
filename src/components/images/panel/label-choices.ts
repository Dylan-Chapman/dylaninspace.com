/**
 * What's chosen about the viewer's labels: which galaxies and quasars behind
 * are hidden and which names go below their rings. In the dev server, the
 * panel's buttons change them and save them to the entry's labels.json.
 */
import {
  LABEL_CHOICES,
  LABEL_CHOICES_ROUTE,
  type LabelChoice,
} from "@/utils/label-choices";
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

const BUTTON_TEXT: Record<LabelChoice, [off: string, on: string]> = {
  hidden: ["Hide object", "Show object"],
  namesBelow: ["Move name below", "Move name above"],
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

  const buttonFor = (choice: LabelChoice) =>
    row?.querySelector<HTMLButtonElement>(`[data-label-choice="${choice}"]`);

  function showButtons() {
    if (!row) return;
    for (const choice of LABEL_CHOICES) {
      const button = buttonFor(choice)!;
      const simbad = offered[choice];
      button.hidden = !simbad;
      if (simbad)
        button.textContent = BUTTON_TEXT[choice][+chosen[choice].has(simbad)];
    }
    row.hidden = LABEL_CHOICES.every((choice) => !offered[choice]);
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
    showButtons();
  }

  for (const choice of LABEL_CHOICES)
    buttonFor(choice)?.addEventListener("click", () => toggle(choice));

  return {
    isHidden: (simbad: string) => chosen.hidden.has(simbad),
    isNameBelow: (simbad?: string) =>
      simbad !== undefined && chosen.namesBelow.has(simbad),

    /** Offers the buttons for what's chosen, or takes them away: hiding only for a galaxy or quasar behind, and the side its name goes on for anything SIMBAD names. */
    offer(what: Offered | undefined) {
      if (!folder) return;
      offered.hidden = what?.behind ? what.simbad : undefined;
      offered.namesBelow = what?.simbad;
      showButtons();
    },

    /** Calls `listener` each time a choice is made or taken back, until `signal` aborts. */
    listen(listener: Listener, signal?: AbortSignal) {
      listeners.add(listener);
      signal?.addEventListener("abort", () => listeners.delete(listener));
    },
  };
}
