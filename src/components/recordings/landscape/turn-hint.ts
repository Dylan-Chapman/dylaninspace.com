/** Puts away the hint under the landscape once the reader has turned it or moved a handle. */

/** Finds the hint, and returns what to call when the reader has done what it says. */
export function turnHint(viewer: HTMLElement, view: HTMLElement) {
  const hint = viewer.querySelector<HTMLElement>("[data-turn-hint]")!;
  let held = 0;
  let done = false;

  // The landscape grows into the hint's place, which would move a handle away
  // from the finger on it, so the hint stays until the reader lets go.
  const putAwayOnceFree = () => {
    if (done && held === 0) hint.inert = true;
  };
  view.addEventListener("gotpointercapture", () => {
    held += 1;
  });
  view.addEventListener("lostpointercapture", () => {
    held -= 1;
    putAwayOnceFree();
  });

  return function markDone() {
    done = true;
    putAwayOnceFree();
  };
}
