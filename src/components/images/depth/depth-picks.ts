/** Goes through what's worth finding in the 3D view: the list, its buttons, and flying to each pick. */
import type { ObjectInView } from "@/utils/other-objects";
import { pickButtons } from "../panel/pick-buttons";
import { stepThrough } from "../shared/group";
import type { ThingToFind } from "../shared/pick";
import { pickList } from "../shared/pick-list";
import type { Choices } from "./choices";
import { spotBeforeObject, spotBeforeStars, type Around } from "./flight";
import type { Spot } from "./projection";

export function depthPicks(
  viewer: HTMLElement,
  listed: ThingToFind[],
  {
    choices,
    objects,
    choicesIn,
    placeOf,
    around,
    whole,
    chosen,
    choose,
    flyTo,
    highlight,
  }: {
    choices: Choices;
    objects: ObjectInView[];
    /** What a pick is among what the reader can choose, the one to describe first. */
    choicesIn: (pick: ThingToFind) => number[];
    placeOf: (choice: number) => number[];
    around: Around;
    /** Where the whole photograph is seen from Earth. */
    whole: Spot;
    chosen: () => number;
    choose: (choice: number) => void;
    flyTo: (spot: Spot) => void;
    /** Highlights stars and objects as if they were pointed at. */
    highlight: (choices: number[]) => void;
  },
) {
  const offered = listed.flatMap((pick, i) => (pick.photographOnly ? [] : [i]));
  const offeredPicks = offered.map((i) => listed[i]);
  const found = offeredPicks.map(choicesIn);
  const picks = pickList(offeredPicks, (pick) => found[pick] ?? []);
  let active = false;
  let pointedAt = -1;
  let stopButtons: AbortController | undefined;

  const chosenPick = () =>
    active && chosen() >= 0 ? picks.pickOf(chosen()) : -1;

  function highlightNow() {
    highlight(picks.choicesOf(pointedAt >= 0 ? pointedAt : chosenPick()));
  }

  function spotBefore(pick: number) {
    const found = picks.choicesOf(pick);
    const object = objects[choices.objectOf(found[0])];
    if (!object) return spotBeforeStars(found.map(placeOf), around);
    const { x, y, rx, ry } = object.outline;
    return spotBeforeObject({ x, y, size: 2 * Math.max(rx, ry) }, around);
  }

  function goTo(pick: number) {
    const [first] = picks.choicesOf(pick);
    if (first === undefined) return;
    pointedAt = -1;
    // The list's buttons are gone once the panel describes the pick, so the
    // viewer's keys need the focus.
    if (chosen() < 0) viewer.focus();
    choose(first);
    flyTo(spotBefore(pick));
  }

  // Goes back to the list and the whole photograph, seen from Earth.
  function seeAll() {
    viewer.focus();
    choose(-1);
    flyTo(whole);
  }

  return {
    /** Everything on the list, to ring together. */
    group: picks.group,
    /** Whether the reader is going through the list. */
    get active() {
      return active;
    },
    /** Starts going through the list, or stops. An empty one never starts. */
    use(on: boolean) {
      active = on && picks.count > 0;
      pointedAt = -1;
      viewer.toggleAttribute("data-worth-finding", active);
      stopButtons?.abort();
      if (!active) return;
      stopButtons = new AbortController();
      pickButtons(
        viewer,
        offered,
        {
          onPick: goTo,
          onPoint(pick) {
            pointedAt = pick;
            highlightNow();
          },
          onStep: (step) => goTo(chosenPick() + step),
          onSeeAll: seeAll,
        },
        stopButtons.signal,
      );
    },
    /** Goes to the next pick or the one before, or from the last back to the list. */
    step(by: 1 | -1) {
      const pick = stepThrough([...offered.keys()], chosenPick(), by);
      if (pick < 0) seeAll();
      else goTo(pick);
    },
    seeAll,
    /** Flies to the chosen pick, if one is chosen. */
    flyToChosen() {
      const pick = chosenPick();
      if (pick >= 0) flyTo(spotBefore(pick));
    },
    highlightNow,
    /** What the panel says about a choice as something worth finding. */
    about: (choice: number) =>
      active ? picks.about(picks.pickOf(choice)) : undefined,
  };
}
