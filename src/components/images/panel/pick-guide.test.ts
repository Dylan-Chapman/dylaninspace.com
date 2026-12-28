import { expect, it } from "vitest";
import type { ThingToFind } from "../shared/pick";
import { pickGuide } from "./pick-guide";

const pick = (name: string, photographOnly = false): ThingToFind => ({
  name,
  why: `${name} is worth finding.`,
  objects: [name],
  stars: [],
  photographOnly,
});

function going(listed: ThingToFind[], choicesIn: number[][]) {
  const viewer = {
    toggleAttribute() {},
    focus() {},
    querySelector: () => null,
    querySelectorAll: () => [],
  } as unknown as HTMLElement;
  let chosen = -1;
  const went: (number[] | "whole" | "stopped")[] = [];
  const guide = pickGuide(viewer, listed, {
    choicesIn: (one) => choicesIn[listed.indexOf(one)],
    offers: (one) => !one.photographOnly,
    chosen: () => chosen,
    choose: (choice) => (chosen = choice),
    travelTo: (choices) => went.push(choices),
    seeWhole: () => went.push("whole"),
    stopTraveling: () => went.push("stopped"),
    highlight() {},
    onStop: () => (chosen = -1),
  });
  guide.use(true);
  return { guide, went, chosen: () => chosen };
}

it("goes past one the view can't show, and numbers the rest without it", () => {
  const { guide, went, chosen } = going(
    [pick("A pair"), pick("A jet", true), pick("A cloud")],
    [[4, 7], [1], [2]],
  );
  guide.step(1);
  expect(chosen()).toBe(4);
  guide.step(1);
  expect(guide.about(chosen())).toMatchObject({ number: 2, of: 2 });
  guide.step(1);
  expect(chosen()).toBe(-1);
  expect(went).toEqual([[4, 7], [2], "whole"]);
});

it("never starts when there's nothing it can show", () => {
  expect(going([pick("A jet", true)], [[1]]).guide.active).toBe(false);
});

it("stays on the list when a pick's stars haven't been found", () => {
  const { guide, went, chosen } = going([pick("A star")], [[]]);
  guide.step(1);
  expect(chosen()).toBe(-1);
  expect(went).toEqual([]);
});

it("stops the reader on the way to a pick when the panel closes, but not on the way back", () => {
  const there = going([pick("A star")], [[4]]);
  there.guide.step(1);
  there.guide.close();
  expect(there.went).toEqual([[4], "stopped"]);
  expect(there.guide.active).toBe(false);

  const back = going([pick("A star")], [[4]]);
  back.guide.step(1);
  back.guide.back();
  expect(back.guide.active).toBe(true);
  back.guide.back();
  expect(back.went).toEqual([[4], "whole"]);
  expect(back.guide.active).toBe(false);
});
