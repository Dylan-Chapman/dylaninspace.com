/** Opens the viewer's side view, whose script loads the first time the reader opens it. */
import type { sideTurn } from "../side-view/side-turn";

export function sideSwitch(
  stage: HTMLElement,
  /** Called if the page can't draw the side view's stars. */
  starsMissing: () => void,
  leavingPage: AbortSignal,
) {
  const loadingLine = stage.querySelector<HTMLElement>("[data-side-loading]")!;
  let loading: Promise<void> | undefined;
  let side: ReturnType<typeof sideTurn> | undefined;
  let starsShown = false;

  // Whatever fails to load is tried again the next time the side view opens.
  async function load() {
    loadingLine.textContent = "Loading the distances…";
    loadingLine.hidden = false;
    try {
      if (!side) {
        const { sideTurn } = await import("../side-view/side-turn");
        if (leavingPage.aborted) return;
        side = sideTurn(stage, {
          starsShown,
          starsMissing,
          signal: leavingPage,
        });
      }
    } catch (error) {
      console.error(error);
      loadingLine.textContent = "The distances didn’t load.";
      loading = undefined;
      return;
    }
    if (await side.loadCutOuts()) loadingLine.hidden = true;
    else {
      loadingLine.textContent = "Part of the photograph didn’t load.";
      loading = undefined;
    }
  }

  return {
    show() {
      loading ??= load();
    },
    showStars(on: boolean) {
      starsShown = on;
      side?.showStars(on);
    },
    /** Turns the drawing for an arrow key, and says whether `key` was one. */
    pressKey: (key: string) => side?.pressKey(key) ?? false,
  };
}
