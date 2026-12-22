import { expect, it } from "vitest";
import { stackedNames, type Flag } from "./stacked-names";

const flag = (x: number, leftward = false): Flag => ({
  x,
  width: 100,
  height: 20,
  leftward,
});

it("keeps names with room between them at the same height", () => {
  expect(stackedNames([flag(0), flag(200), flag(400)])).toEqual([0, 0, 0]);
});

it("puts the name farther left higher, so its line misses the other name", () => {
  const [left, right] = stackedNames([flag(0), flag(50)]);
  expect(right).toBe(0);
  expect(left).toBeGreaterThanOrEqual(20);
});

it("stacks every name that would cover another", () => {
  const lifts = stackedNames([flag(0), flag(10), flag(20)]);
  const lowestFirst = lifts.toSorted((a, b) => a - b);
  expect(lowestFirst[1] - lowestFirst[0]).toBeGreaterThanOrEqual(20);
  expect(lowestFirst[2] - lowestFirst[1]).toBeGreaterThanOrEqual(20);
});

it("keeps a name off the line of a higher name", () => {
  const [left, , raised] = stackedNames([flag(0), flag(150), flag(90)]);
  expect(raised).toBeGreaterThanOrEqual(20);
  expect(left).toBeGreaterThanOrEqual(raised + 20);
});

it("puts the later of two sounds at the same frequency lower", () => {
  const [earlier, later] = stackedNames([flag(0), flag(0)]);
  expect(later).toBeLessThan(earlier);
});

it("counts a name to the left of its line where it's printed", () => {
  expect(stackedNames([flag(0), flag(150, true)])).not.toEqual([0, 0]);
  expect(stackedNames([flag(0), flag(210, true)])).toEqual([0, 0]);
});
