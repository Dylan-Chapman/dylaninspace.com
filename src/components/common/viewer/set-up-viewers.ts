/** Sets up each viewer on a page, both when the site is first opened and after a page transition. */

/** Calls `setUp` once for each viewer `selector` finds, with a signal that aborts when the reader leaves its page. */
export function setUpViewers(
  selector: string,
  setUp: (dialog: HTMLDialogElement, leavingPage: AbortSignal) => void,
) {
  document.addEventListener("astro:page-load", () => {
    const leaving = new AbortController();
    document.addEventListener("astro:before-swap", () => leaving.abort(), {
      once: true,
    });
    for (const dialog of document.querySelectorAll<HTMLDialogElement>(
      selector,
    )) {
      if (dialog.dataset.ready !== undefined) continue;
      dialog.dataset.ready = "";
      setUp(dialog, leaving.signal);
    }
  });
}
