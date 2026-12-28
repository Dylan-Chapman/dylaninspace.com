import { expect, it } from "vitest";
import { pickList } from "./pick-list";

const pair = {
  name: "HD 1 and HD 2",
  why: "They only look close.",
  objects: [],
  stars: [
    { ra: 1, dec: 2 },
    { ra: 1, dec: 3 },
  ],
};
const galaxy = {
  name: "NGC 1",
  why: "It's edge-on.",
  objects: ["NGC 1"],
  stars: [],
  wikipedia: "NGC 1",
};
const list = pickList([pair, galaxy], (pick) => [[7, 9], [0]][pick]);

it("finds the pick that either star of a pair belongs to", () => {
  expect([7, 9, 0, 3].map(list.pickOf)).toEqual([0, 0, 1, -1]);
});

it("numbers the picks from one, and says nothing about anything else", () => {
  expect(list.about(1)).toEqual({
    number: 2,
    of: 2,
    name: "NGC 1",
    why: "It's edge-on.",
    wikipedia: "NGC 1",
  });
  expect(list.about(-1)).toBeUndefined();
});

it("rings everything on the list together", () => {
  expect(list.group).toEqual({ objects: ["NGC 1"], stars: pair.stars });
});
