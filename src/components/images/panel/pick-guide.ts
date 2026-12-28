/** Goes through what's worth finding in either of the viewer's views: the list, its buttons, and going to each pick. */
import { stepThrough } from "../shared/group";
import type { ThingToFind } from "../shared/pick";
import { pickList } from "./pick-list";
import { pickButtons } from "./pick-buttons";

export function pickGuide(
  viewer: HTMLElement,
  listed: ThingToFind[],
  {
    choicesIn,
    offers = () => true,
    chosen,
    choose,
    travelTo,
    seeWhole,
    stopTraveling,
    highlight,
    onStop,
  }: {
    /** What a pick is among what the reader can choose, the one to describe first. */
    choicesIn: (pick: ThingToFind) => number[];
    /** Whether the view can show a pick. */
    offers?: (pick: ThingToFind) => boolean;
    chosen: () => number;
    choose: (choice: number) => void;
    /** Takes the reader to stars and objects, with all of them in view. */
    travelTo: (choices: number[]) => void;
    /** Takes the reader back to the whole photograph. */
    seeWhole: () => void;
    /** Stops the reader on the way to stars and objects, wherever they are. */
    stopTraveling: () => void;
    /** Highlights stars and objects as if they were pointed at, and no others. */
    highlight: (choices: number[]) => void;
    /** Called when the reader stops going through the list, to take away its rings and what's chosen. */
    onStop: () => void;
  },
) {
  const offered = [...listed.keys()].filter((i) => offers(listed[i]));
  const choicesOf = (pick: number) =>
    pick in offered ? choicesIn(listed[offered[pick]]) : [];
  const picks = pickList(
    offered.map((i) => listed[i]),
    choicesOf,
  );
  let active = false;
  let pointedAt = -1;
  let stopButtons: AbortController | undefined;
  let towardPick = false;

  const chosenPick = () =>
    active && chosen() >= 0 ? picks.pickOf(chosen()) : -1;

  function highlightNow() {
    highlight(choicesOf(pointedAt >= 0 ? pointedAt : chosenPick()));
  }

  function pointAt(pick: number) {
    pointedAt = pick;
    highlightNow();
  }

  function travelToPick(choices: number[]) {
    towardPick = true;
    travelTo(choices);
  }

  function goTo(pick: number) {
    const choices = choicesOf(pick);
    if (choices.length === 0) return;
    pointAt(-1);
    // The list's buttons are gone once the panel describes the pick, so the
    // viewer's keys need the focus.
    if (chosen() < 0) viewer.focus();
    choose(choices[0]);
    travelToPick(choices);
  }

  function seeAll() {
    viewer.focus();
    choose(-1);
    towardPick = false;
    seeWhole();
  }

  function use(on: boolean) {
    active = on && picks.count > 0;
    viewer.toggleAttribute("data-worth-finding", active);
    pointAt(-1);
    stopButtons?.abort();
    if (!active) return;
    stopButtons = new AbortController();
    pickButtons(
      viewer,
      offered,
      {
        onPick: goTo,
        onPoint: pointAt,
        onStep: (step) => goTo(chosenPick() + step),
        onSeeAll: seeAll,
      },
      stopButtons.signal,
    );
  }

  // The way back to the whole photograph goes on, so closing the list during
  // it doesn't leave the reader partway.
  function stop() {
    use(false);
    if (towardPick) stopTraveling();
    towardPick = false;
    onStop();
  }

  return {
    /** Everything on the list, to ring together. */
    group: picks.group,
    /** Whether the reader is going through the list. */
    get active() {
      return active;
    },
    /** Starts going through the list, or stops. An empty one never starts. */
    use,
    /** Lets go of what's chosen, and of the list if the reader is going through it, as closing the panel does. */
    close() {
      if (active) stop();
      else choose(-1);
    },
    /** Goes back a step, as Escape does: from one worth finding to the list, or from anything else to nothing chosen. */
    back() {
      if (!active) choose(-1);
      else if (chosen() >= 0) seeAll();
      else stop();
    },
    /** Goes to the next pick or the one before, or from the last back to the list. */
    step(by: 1 | -1) {
      const pick = stepThrough([...offered.keys()], chosenPick(), by);
      if (pick < 0) seeAll();
      else goTo(pick);
    },
    /** Goes back to the list and the whole photograph. */
    seeAll,
    /** Goes to the chosen pick, if one is chosen. */
    goToChosen() {
      const pick = chosenPick();
      if (pick >= 0) travelToPick(choicesOf(pick));
    },
    /** Highlights the pick pointed at in the list, or else the chosen one, so both stars of a pair stay marked. */
    highlightNow,
    /** What the panel says about a choice as something worth finding. */
    about: (choice: number) =>
      active ? picks.about(picks.pickOf(choice)) : undefined,
  };
}
