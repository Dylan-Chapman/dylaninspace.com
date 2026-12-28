/** Lists the marked moments on the moment picker's card, to hear, label or remove. */
import type { PickedMoment } from "./picked-moments";

interface Actions {
  hear: (moment: PickedMoment) => void;
  choose: (moment: PickedMoment) => void;
  label: (moment: PickedMoment, words: string) => void;
  remove: (moment: PickedMoment) => void;
}

export function momentList(picker: HTMLElement, actions: Actions) {
  const list = picker.querySelector<HTMLElement>("[data-picked]")!;
  const row = picker.querySelector<HTMLTemplateElement>("[data-picked-row]")!;
  let shown: PickedMoment[] = [];

  function rowFor(moment: PickedMoment, i: number) {
    const made = row.content.cloneNode(true) as DocumentFragment;
    const label = made.querySelector("input")!;
    const hear = made.querySelector<HTMLElement>("[data-hear]")!;
    const remove = made.querySelector("[data-remove]")!;
    hear.textContent = String(i + 1);
    label.value = moment.label;
    made
      .querySelector("li")!
      .addEventListener("focusin", () => actions.choose(moment));
    hear.addEventListener("click", () => actions.hear(moment));
    label.addEventListener("input", () => actions.label(moment, label.value));
    remove.addEventListener("click", () => actions.remove(moment));
    return made;
  }

  // Typing a label would otherwise play, skip or turn the landscape, and the
  // viewer would take the focus back.
  for (const kind of ["keydown", "click"])
    list.addEventListener(kind, (event) => {
      if ((event.target as Element).matches("input")) event.stopPropagation();
    });

  return {
    show(moments: PickedMoment[]) {
      shown = moments;
      list.replaceChildren(...moments.map(rowFor));
    },
    highlight(chosen?: PickedMoment) {
      [...list.children].forEach((item, i) =>
        item.toggleAttribute("data-chosen", shown[i] === chosen),
      );
    },
    focusLabelOf(moment: PickedMoment) {
      list.querySelectorAll("input")[shown.indexOf(moment)]?.focus();
    },
  };
}
