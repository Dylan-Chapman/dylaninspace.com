/** Opens and closes a dev server's card, copies its lines, and remembers how it was left until the tab closes. */

const COPIED_MS = 1500;

/** Calls `changed` when the card opens or closes. `name` keeps what it remembers apart from other cards'. */
export function devCard(card: HTMLElement, name: string, changed: () => void) {
  const toggle = card.querySelector<HTMLElement>("[data-dev-toggle]")!;
  const copy = card.querySelector<HTMLElement>("[data-dev-copy]")!;
  const lines = card.querySelector<HTMLElement>("[data-dev-lines]")!;
  const keyFor = (what: string) => `${name}:${location.pathname}:${what}`;
  const recall = (what: string) => sessionStorage.getItem(keyFor(what));
  const remember = (what: string, value: string) =>
    sessionStorage.setItem(keyFor(what), value);

  let on = recall("on") === "true";
  function show() {
    card.toggleAttribute("data-on", on);
    toggle.setAttribute("aria-pressed", String(on));
  }

  toggle.addEventListener("click", () => {
    on = !on;
    remember("on", String(on));
    show();
    changed();
  });
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(lines.textContent!);
      copy.textContent = "Copied";
    } catch {
      getSelection()?.selectAllChildren(lines);
      copy.textContent = "Selected";
    }
    setTimeout(() => (copy.textContent = "Copy"), COPIED_MS);
  });
  // What's under the card would move or zoom.
  for (const kind of ["pointerdown", "dblclick"])
    card.addEventListener(kind, (event) => event.stopPropagation());
  show();

  return {
    get on() {
      return on;
    },
    recall,
    remember,
    /** Shows the lines to copy into the entry, if there are any. */
    give(text: string) {
      lines.textContent = text;
      lines.hidden = copy.hidden = !text;
    },
  };
}
