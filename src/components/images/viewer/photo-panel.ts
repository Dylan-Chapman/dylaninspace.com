/** The panel describing what's chosen on the viewer's photograph, which it shares with the 3D view. */
import type { ObjectInView } from "@/utils/other-objects";
import type { ChosenStar } from "../shared/star-description/chosen-star";
import type { Photographed } from "../shared/star-description/distance";
import { pointOn } from "../shared/point-on";
import type { AboutPick } from "../panel/chosen-panel";
import { partsOf } from "./viewer-parts";

type PanelControls = ReturnType<
  typeof import("../panel/chosen-panel").chosenPanel
>;

export function photoPanel(
  dialog: HTMLDialogElement,
  /** Called when the reader closes the panel. */
  onClose: () => void,
) {
  const part = partsOf(dialog);
  const stage = part("stage");
  // The 3D view sets up its own panel while it's shown, so this one is set
  // up only when something is chosen on the photograph, and taken down when
  // the 3D view opens.
  let panel: Promise<PanelControls> | undefined;
  let stop: AbortController | undefined;

  function ready() {
    stop ??= new AbortController();
    const signal = stop.signal;
    panel ??= import("../panel/chosen-panel").then(({ chosenPanel }) =>
      chosenPanel(part("chosen-panel"), {
        pointOnStage: (event) => pointOn(stage, event),
        onClose,
        signal,
      }),
    );
    return panel;
  }

  const close = () => panel?.then((it) => it.close());

  return {
    /** Lists what's worth finding, unless `stillListed` says something has been chosen by then. */
    showPicks(stillListed: () => boolean) {
      ready().then((it) => stillListed() && it.showPicks());
    },

    /** Describes an object, unless `stillChosen` says another has been chosen by then. */
    showObject(
      object: ObjectInView,
      stillChosen: () => boolean,
      pick?: AboutPick,
    ) {
      ready().then((it) => stillChosen() && it.showObject(object, pick));
    },

    /**
     * Describes a star once `described` gives its details, unless another
     * has been chosen by then. The panel waits until then, so its text
     * doesn't change while the reader is reading it.
     */
    showStar(
      described: Promise<{ star: ChosenStar; photographed: Photographed }>,
      stillChosen: () => boolean,
      pick?: AboutPick,
    ) {
      const opened = ready();
      opened.then((it) => stillChosen() && it.wait());
      Promise.all([opened, described]).then(([it, { star, photographed }]) => {
        if (stillChosen()) it.show(star, photographed, pick);
      });
    },

    close,

    /** Closes the panel and takes it down, so the 3D view can set up its own. */
    handOver() {
      close();
      stop?.abort();
      stop = undefined;
      panel = undefined;
    },
  };
}
